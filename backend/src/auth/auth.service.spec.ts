import { createHmac } from 'node:crypto';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getConnectionToken, getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { BcryptService } from '../common/bcrypt/bcrypt.service';
import { ModelHasRole } from '../database/models/model-has-role.model';
import { User } from '../database/models/user.model';
import { AuthService } from './auth.service';
import { SesionesCerradasService } from './sesiones-cerradas.service';

describe('AuthService', () => {
  let service: AuthService;
  let hashLaravel: string;

  const userModel = { findOne: jest.fn(), findByPk: jest.fn() };
  const cerradas = { estaCerrada: jest.fn() };
  const sequelize = { query: jest.fn() };
  const modelHasRoleModel = { findAll: jest.fn() };
  const jwtService = {
    signAsync: jest.fn().mockResolvedValue('token-firmado'),
  };
  const config = {
    get: jest.fn((clave: string) => {
      if (clave === 'auth.jwtSecret') return 'secreto';
      if (clave === 'auth.jwtExpiresInSeconds') return 3600;
      return undefined;
    }),
  };

  const usuarioBase = () => ({
    id: 7,
    name: 'Nombre cuenta',
    email: 'ana@correo.com',
    password: hashLaravel,
    verificacion: true,
    servidor: {
      nombre: 'ANA',
      primerApellido: 'LOPEZ',
      segundoApellido: 'RUIZ',
    },
  });

  const huellaDe = (hash: string) =>
    createHmac('sha256', 'secreto')
      .update(hash)
      .digest('base64url')
      .slice(0, 22);

  const sesion = (extra: object = {}) => ({
    sub: 7,
    email: 'ana@correo.com',
    roles: ['Administrador'],
    sid: 'sid-1',
    huella: huellaDe(hashLaravel),
    ...extra,
  });

  beforeAll(async () => {
    // Laravel guarda los hashes con prefijo $2y$.
    const hash = await bcrypt.hash('secreto123', 4);
    hashLaravel = hash.replace(/^\$2[abxy]\$/, '$2y$');
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    const modulo = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getConnectionToken(), useValue: sequelize },
        { provide: getModelToken(User), useValue: userModel },
        { provide: getModelToken(ModelHasRole), useValue: modelHasRoleModel },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: config },
        { provide: SesionesCerradasService, useValue: cerradas },
        {
          provide: BcryptService,
          useValue: {
            hash: (p: string, c: number) => bcrypt.hash(p, c),
            compare: (p: string, h: string) => bcrypt.compare(p, h),
          },
        },
      ],
    }).compile();
    service = modulo.get(AuthService);
  });

  it('inicia sesión con un hash $2y$ de Laravel y no devuelve la contraseña', async () => {
    userModel.findOne.mockResolvedValue(usuarioBase());
    modelHasRoleModel.findAll.mockResolvedValue([
      { rol: { name: 'Administrador' } },
    ]);

    const res = await service.login('ana@correo.com', 'secreto123');

    expect(res.token).toBe('token-firmado');
    expect(res.usuario).toEqual({
      id: 7,
      nombre: 'ANA LOPEZ RUIZ',
      email: 'ana@correo.com',
      roles: ['Administrador'],
    });
    expect(JSON.stringify(res)).not.toContain(hashLaravel);
    expect(jwtService.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: 7,
        sid: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
        huella: huellaDe(hashLaravel),
      }),
      expect.objectContaining({ expiresIn: 3600 }),
    );
  });

  it('cada inicio de sesión tiene su propio sid', async () => {
    userModel.findOne.mockResolvedValue(usuarioBase());
    modelHasRoleModel.findAll.mockResolvedValue([]);
    await service.login('ana@correo.com', 'secreto123');
    await service.login('ana@correo.com', 'secreto123');
    const firmados = jwtService.signAsync.mock.calls as [{ sid: string }][];
    const [a, b] = firmados.map(([payload]) => payload.sid);
    expect(a).not.toBe(b);
  });

  it('firmarToken da el plazo completo y conserva sid y huella', async () => {
    await service.firmarToken({
      sub: 7,
      email: 'ana@correo.com',
      roles: ['Consulta'],
      sid: 'sid-1',
      huella: 'h',
      iat: 1,
      exp: 2,
    } as never);

    expect(jwtService.signAsync).toHaveBeenCalledWith(
      {
        sub: 7,
        email: 'ana@correo.com',
        roles: ['Consulta'],
        sid: 'sid-1',
        huella: 'h',
      },
      { secret: 'secreto', expiresIn: 3600 },
    );
  });

  it('rechaza una contraseña incorrecta (401)', async () => {
    userModel.findOne.mockResolvedValue(usuarioBase());
    await expect(
      service.login('ana@correo.com', 'mala'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza un correo inexistente (401)', async () => {
    userModel.findOne.mockResolvedValue(null);
    await expect(service.login('nadie@correo.com', 'x')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('permite entrar a un declarante sin rol ni verificación', async () => {
    userModel.findOne.mockResolvedValue({
      ...usuarioBase(),
      verificacion: false,
    });
    modelHasRoleModel.findAll.mockResolvedValue([]);
    const r = await service.login('ana@correo.com', 'secreto123');
    expect(r.usuario.roles).toEqual([]);
    expect(r.usuario).not.toHaveProperty('password');
  });

  const fila = (nombre: string | null) => ({ nombre, password: hashLaravel });

  it('validarSesion usa los roles de la BD, no los del token', async () => {
    sequelize.query.mockResolvedValueOnce([fila('Consulta')]);
    await expect(service.validarSesion(sesion())).resolves.toEqual([
      'Consulta',
    ]);
    sequelize.query.mockResolvedValueOnce([fila(null)]);
    await expect(service.validarSesion(sesion())).resolves.toEqual([]);
    expect(sequelize.query).toHaveBeenCalledTimes(2);
  });

  it.each([{ sid: undefined }, { huella: undefined }])(
    'validarSesion rechaza un token sin %o',
    async (falta) => {
      sequelize.query.mockResolvedValue([fila('Consulta')]);
      await expect(service.validarSesion(sesion(falta))).rejects.toThrow(
        'Sesión no válida',
      );
    },
  );

  it('validarSesion rechaza una sesión cerrada', async () => {
    sequelize.query.mockResolvedValueOnce([fila('Consulta')]);
    cerradas.estaCerrada.mockReturnValueOnce(true);
    await expect(service.validarSesion(sesion())).rejects.toThrow(
      'Sesión no válida',
    );
    expect(cerradas.estaCerrada).toHaveBeenCalledWith('sid-1');
  });

  it('validarSesion rechaza al usuario que ya no existe', async () => {
    sequelize.query.mockResolvedValueOnce([]);
    await expect(service.validarSesion(sesion())).rejects.toThrow(
      'Sesión no válida',
    );
  });

  it.each(['A'.repeat(22), 'corta'])(
    'validarSesion rechaza la huella distinta %s',
    async (huella) => {
      sequelize.query.mockResolvedValueOnce([fila('Consulta')]);
      await expect(service.validarSesion(sesion({ huella }))).rejects.toThrow(
        'Sesión no válida',
      );
    },
  );

  it('validarSesion rechaza la sesión si cambió la contraseña', async () => {
    sequelize.query.mockResolvedValueOnce([
      { nombre: null, password: '$2y$10$otrohash' },
    ]);
    await expect(service.validarSesion(sesion())).rejects.toThrow(
      'Sesión no válida',
    );
  });

  it('tras cambiar la contraseña firma el mismo sid con la huella actual', async () => {
    userModel.findByPk.mockResolvedValue({ password: '$2b$10$nuevohash' });
    await expect(service.tokenTrasCambioDeContrasena(sesion())).resolves.toBe(
      'token-firmado',
    );
    expect(jwtService.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        sid: 'sid-1',
        huella: huellaDe('$2b$10$nuevohash'),
      }),
      expect.anything(),
    );
  });

  it('perfil devuelve el usuario sin contraseña', async () => {
    modelHasRoleModel.findAll.mockResolvedValue([
      { rol: { name: 'Consulta' } },
    ]);
    userModel.findOne.mockResolvedValue(usuarioBase());
    const perfil = await service.perfil(7);
    expect(perfil).toEqual({
      id: 7,
      nombre: 'ANA LOPEZ RUIZ',
      email: 'ana@correo.com',
      roles: ['Consulta'],
    });
  });
});
