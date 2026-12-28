import {
  INestApplication,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../src/auth/guards/roles.guard';
import { LimiteIntentosService } from '../src/auth/limite-intentos.service';
import { SesionesCerradasService } from '../src/auth/sesiones-cerradas.service';

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  const auth = { login: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const modulo = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: auth },
        LimiteIntentosService,
        SesionesCerradasService,
        { provide: ConfigService, useValue: { get: jest.fn() } },
      ],
    })
      // Los guards no se usan en login; se evita resolver sus dependencias.
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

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

  it('POST /api/auth/login con credenciales inválidas responde 401', async () => {
    auth.login.mockRejectedValue(
      new UnauthorizedException('Credenciales inválidas'),
    );
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'a@b.com', password: 'x' });
    expect(res.status).toBe(401);
  });

  it('POST /api/auth/login con cuerpo inválido responde 400', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'no-es-correo', password: '' });
    expect(res.status).toBe(400);
  });
});
