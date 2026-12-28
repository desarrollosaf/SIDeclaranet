import { HttpException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LimiteIntentosService } from './limite-intentos.service';

describe('AuthController: límite de intentos', () => {
  const servicio = {
    login: jest.fn(),
    ponerSesion: jest.fn(),
    cerrarSesion: jest.fn(),
  };
  const res = {} as Response;
  const dto = { email: 'ana@correo.com', password: 'x' };
  const req = { ip: '10.0.0.1' } as Request;
  let limite: LimiteIntentosService;
  let controlador: AuthController;

  beforeEach(() => {
    jest.resetAllMocks();
    limite = new LimiteIntentosService({
      get: () => undefined,
    } as unknown as ConfigService);
    controlador = new AuthController(
      servicio as unknown as AuthService,
      limite,
    );
  });

  it('de 50 logins simultáneos fallidos solo 5 llegan al servicio', async () => {
    servicio.login.mockImplementation(
      () =>
        new Promise((_, rechazar) =>
          setImmediate(() => rechazar(new UnauthorizedException())),
        ),
    );
    const resultados = await Promise.allSettled(
      Array.from({ length: 50 }, () => controlador.login(dto, req, res)),
    );
    expect(servicio.login).toHaveBeenCalledTimes(5);
    const estados = resultados.map((r) =>
      r.status === 'rejected' ? (r.reason as HttpException).getStatus() : 200,
    );
    expect(estados.filter((e) => e === 401)).toHaveLength(5);
    expect(estados.filter((e) => e === 429)).toHaveLength(45);
  });

  it('un login correcto no deja intentos contados', async () => {
    const usuario = { id: 7 };
    servicio.login.mockResolvedValue({ usuario, sesion: { sub: 7 } });
    servicio.ponerSesion.mockResolvedValue(123);
    await expect(controlador.login(dto, req, res)).resolves.toEqual({
      usuario,
      vence: 123,
    });
    expect(servicio.ponerSesion).toHaveBeenCalledWith(res, { sub: 7 });
    expect(limite.tamano).toBe(0);
  });

  it('cerrar-sesion entrega al servicio el token de la cookie', async () => {
    await controlador.cerrarSesion(
      { headers: { cookie: 'declaranet_sesion=abc' } } as Request,
      res,
    );
    expect(servicio.cerrarSesion).toHaveBeenCalledWith('abc', res);
  });

  it('un error que no es de credenciales no cuenta', async () => {
    servicio.login.mockRejectedValue(new HttpException('x', 500));
    await expect(controlador.login(dto, req, res)).rejects.toThrow('x');
    expect(limite.tamano).toBe(0);
  });
});
