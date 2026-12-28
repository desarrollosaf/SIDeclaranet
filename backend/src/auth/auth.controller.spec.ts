import { HttpException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LimiteIntentosService } from './limite-intentos.service';
import { SesionesCerradasService } from './sesiones-cerradas.service';

describe('AuthController: límite de intentos', () => {
  const servicio = { login: jest.fn() };
  const cerradas = { cerrar: jest.fn() };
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
      cerradas as unknown as SesionesCerradasService,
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
      Array.from({ length: 50 }, () => controlador.login(dto, req)),
    );
    expect(servicio.login).toHaveBeenCalledTimes(5);
    const estados = resultados.map((r) =>
      r.status === 'rejected' ? (r.reason as HttpException).getStatus() : 200,
    );
    expect(estados.filter((e) => e === 401)).toHaveLength(5);
    expect(estados.filter((e) => e === 429)).toHaveLength(45);
  });

  it('un login correcto no deja intentos contados', async () => {
    servicio.login.mockResolvedValue({ token: 't' });
    await expect(controlador.login(dto, req)).resolves.toEqual({ token: 't' });
    expect(limite.tamano).toBe(0);
  });

  it('cerrar-sesion cierra el sid de la sesión', () => {
    controlador.cerrarSesion({
      user: { sub: 7, sid: 'sid-1' },
    } as unknown as Request);
    expect(cerradas.cerrar).toHaveBeenCalledWith('sid-1');
  });

  it('un error que no es de credenciales no cuenta', async () => {
    servicio.login.mockRejectedValue(new HttpException('x', 500));
    await expect(controlador.login(dto, req)).rejects.toThrow('x');
    expect(limite.tamano).toBe(0);
  });
});
