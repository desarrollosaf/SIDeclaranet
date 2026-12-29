import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getConnectionToken, getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { LimiteIntentosService } from '../src/auth/limite-intentos.service';
import { SesionesCerradasService } from '../src/auth/sesiones-cerradas.service';
import { BcryptService } from '../src/common/bcrypt/bcrypt.service';
import { ContrasenaController } from '../src/contrasena/contrasena.controller';
import { ContrasenaService } from '../src/contrasena/contrasena.service';
import {
  LIMITE_CAMBIO,
  LIMITE_OLVIDE,
} from '../src/contrasena/contrasena.tokens';
import { ModelHasRole } from '../src/database/models/model-has-role.model';
import { User } from '../src/database/models/user.model';

// Sesión en cookie, de punta a punta: controladores, guards y firma reales; la BD es falsa.
describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  const jwt = new JwtService({});
  const CONFIG: Record<string, unknown> = {
    'auth.jwtSecret': 'secreto-de-prueba',
    'auth.jwtExpiresInSeconds': 7200,
    'auth.cookieSegura': true,
  };
  let hash: string;
  const userModel = { findOne: jest.fn(), findByPk: jest.fn() };
  const contrasena = { cambiar: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    hash = 'hash-inicial';
    userModel.findOne.mockImplementation(() =>
      Promise.resolve({
        id: 7,
        name: 'Ana',
        email: 'a@b.com',
        password: hash,
      }),
    );
    userModel.findByPk.mockImplementation(() =>
      Promise.resolve({ password: hash }),
    );
    const modulo = await Test.createTestingModule({
      controllers: [AuthController, ContrasenaController],
      providers: [
        AuthService,
        JwtAuthGuard,
        LimiteIntentosService,
        SesionesCerradasService,
        { provide: LIMITE_OLVIDE, useExisting: LimiteIntentosService },
        { provide: LIMITE_CAMBIO, useExisting: LimiteIntentosService },
        { provide: ContrasenaService, useValue: contrasena },
        { provide: JwtService, useValue: jwt },
        {
          provide: ConfigService,
          useValue: { get: (clave: string) => CONFIG[clave] },
        },
        {
          provide: getConnectionToken(),
          useValue: {
            query: () => Promise.resolve([{ nombre: null, password: hash }]),
          },
        },
        { provide: getModelToken(User), useValue: userModel },
        {
          provide: getModelToken(ModelHasRole),
          useValue: { findAll: () => Promise.resolve([]) },
        },
        {
          provide: BcryptService,
          useValue: { compare: (p: string) => Promise.resolve(p === 'buena') },
        },
      ],
    }).compile();

    app = modulo.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const post = (ruta: string) =>
    request(app.getHttpServer()).post(ruta).set('X-Declaranet', '1');
  const me = (cookie: string) =>
    request(app.getHttpServer())
      .get('/api/auth/me')
      .set('X-Declaranet', '1')
      .set('Cookie', cookie);
  const entrar = (password = 'buena') =>
    post('/api/auth/login').send({ email: 'a@b.com', password });
  const cookies = (res: request.Response): string[] =>
    [res.headers['set-cookie'] ?? []].flat();
  const par = (cookie: string) => cookie.split(';')[0];

  it('login pone la cookie con sus atributos y no devuelve el token', async () => {
    const res = await entrar();
    expect(res.status).toBe(200);
    const [cookie] = cookies(res);
    expect(cookie).toMatch(/^declaranet_sesion=[\w.-]+;/);
    for (const atributo of [
      'Path=/api',
      'HttpOnly',
      'Secure',
      'SameSite=Strict',
    ]) {
      expect(cookie).toContain(atributo);
    }
    // Cookie de sesión: se borra al cerrar el navegador.
    expect(cookie).not.toMatch(/Max-Age|Expires/i);
    const token = par(cookie).split('=')[1];
    expect(Object.keys(res.body as object).sort()).toEqual([
      'usuario',
      'vence',
    ]);
    expect(
      JSON.stringify([res.body, res.headers['x-sesion-vence']]),
    ).not.toContain(token);
    await me(par(cookie)).expect(200);
  });

  it('login con credenciales inválidas 401 y con cuerpo inválido 400', async () => {
    const mala = await entrar('mala');
    expect(mala.status).toBe(401);
    expect(cookies(mala)).toEqual([]);
    await post('/api/auth/login')
      .send({ email: 'no-es-correo', password: '' })
      .expect(400);
  });

  it('sin X-Declaranet responde 403', async () => {
    const cookie = par(cookies(await entrar())[0]);
    const http = app.getHttpServer();
    await request(http)
      .post('/api/auth/login')
      .send({ email: 'a@b.com', password: 'buena' })
      .expect(403);
    await request(http).get('/api/auth/me').set('Cookie', cookie).expect(403);
    await request(http)
      .post('/api/auth/cerrar-sesion')
      .set('Cookie', cookie)
      .expect(403);
    await me(cookie).expect(200);
  });

  it('Authorization: Bearer ya no abre sesión', async () => {
    const token = par(cookies(await entrar())[0]).split('=')[1];
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('X-Declaranet', '1')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });

  it('al cambiar la contraseña gana la última cookie', async () => {
    const { sesion } = await app.get(AuthService).login('a@b.com', 'buena');
    // Con más de un minuto de emitido, el guard también renueva (con la huella vieja).
    const anterior = await jwt.signAsync(
      { ...sesion, iat: Math.floor(Date.now() / 1000) - 120 },
      { secret: 'secreto-de-prueba', expiresIn: 7200 },
    );
    contrasena.cambiar.mockImplementation(() => {
      hash = 'hash-nuevo';
      return Promise.resolve({ mensaje: 'ok' });
    });

    const res = await request(app.getHttpServer())
      .put('/api/auth/contrasena')
      .set('X-Declaranet', '1')
      .set('Cookie', `declaranet_sesion=${anterior}`)
      .send({
        actual: 'buena',
        password: 'nueva1234',
        confirmarPassword: 'nueva1234',
      });

    expect(res.status).toBe(200);
    const puestas = cookies(res);
    expect(puestas).toHaveLength(2);
    // La sesión abierta con la contraseña anterior (otro equipo) deja de servir.
    await me(`declaranet_sesion=${anterior}`).expect(401);
    await me(par(puestas[0])).expect(401);
    await me(par(puestas[1])).expect(200);
  });

  const borra = (res: request.Response) => {
    expect(res.status).toBe(204);
    expect(cookies(res)).toHaveLength(1);
    expect(cookies(res)[0]).toMatch(
      /^declaranet_sesion=;.*Path=\/api;.*Expires=Thu, 01 Jan 1970/,
    );
  };

  it('cerrar-sesion anula la sesión y borra la cookie', async () => {
    const cookie = par(cookies(await entrar())[0]);
    borra(await post('/api/auth/cerrar-sesion').set('Cookie', cookie));
    await me(cookie).expect(401);
  });

  it('cerrar-sesion con el token vencido anula su sid', async () => {
    const { sesion } = await app.get(AuthService).login('a@b.com', 'buena');
    const firmar = (segundos: number) =>
      jwt.signAsync(sesion, {
        secret: 'secreto-de-prueba',
        expiresIn: segundos,
      });
    const vencido = await firmar(-60);
    borra(
      await post('/api/auth/cerrar-sesion').set(
        'Cookie',
        `declaranet_sesion=${vencido}`,
      ),
    );
    await me(`declaranet_sesion=${await firmar(60)}`).expect(401);
  });

  it.each(['', 'declaranet_sesion=basura', 'declaranet_sesion=%E0%A4%A'])(
    'cerrar-sesion con la cookie «%s» da 204 y la borra',
    async (cookie) => {
      borra(await post('/api/auth/cerrar-sesion').set('Cookie', cookie));
    },
  );
});
