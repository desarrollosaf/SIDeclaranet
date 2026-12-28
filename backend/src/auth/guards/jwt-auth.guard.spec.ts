import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from '../auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  const jwtService = { verifyAsync: jest.fn() };
  const config = { get: jest.fn().mockReturnValue('secreto') };
  const authService = {
    validarSesion: jest.fn(),
    ponerSesion: jest.fn(),
  };
  const response = {};
  let guard: JwtAuthGuard;

  const contexto = (request: Record<string, unknown>) =>
    ({
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => response,
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    jest.clearAllMocks();
    guard = new JwtAuthGuard(
      jwtService as unknown as JwtService,
      config as unknown as ConfigService,
      authService as unknown as AuthService,
    );
  });

  it('acepta una sesión vigente y usa los roles actuales de la BD', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: 7,
      email: 'a@b.com',
      roles: ['Administrador'],
      sid: 'sid-1',
      huella: 'h',
    });
    authService.validarSesion.mockResolvedValue(['Consulta']);
    const request: Record<string, unknown> = {
      headers: { cookie: 'declaranet_sesion=abc' },
    };

    await expect(guard.canActivate(contexto(request))).resolves.toBe(true);

    expect(authService.validarSesion).toHaveBeenCalledWith(
      expect.objectContaining({ sub: 7, sid: 'sid-1', huella: 'h' }),
    );
    expect(request['user']).toEqual({
      sub: 7,
      email: 'a@b.com',
      roles: ['Consulta'],
      sid: 'sid-1',
      huella: 'h',
    });
  });

  it('rechaza al usuario que ya no existe (401)', async () => {
    jwtService.verifyAsync.mockResolvedValue({ sub: 7, roles: ['Consulta'] });
    authService.validarSesion.mockRejectedValue(
      new UnauthorizedException('Sesión no válida'),
    );

    await expect(
      guard.canActivate(
        contexto({ headers: { cookie: 'declaranet_sesion=abc' } }),
      ),
    ).rejects.toThrow(new UnauthorizedException('Sesión no válida'));
  });

  it('rechaza un token inválido sin consultar la BD', async () => {
    jwtService.verifyAsync.mockRejectedValue(new Error('jwt malformed'));

    await expect(
      guard.canActivate(
        contexto({ headers: { cookie: 'declaranet_sesion=abc' } }),
      ),
    ).rejects.toThrow(new UnauthorizedException('Token inválido o expirado'));
    expect(authService.validarSesion).not.toHaveBeenCalled();
  });

  it('Authorization: Bearer ya no sirve', async () => {
    await expect(
      guard.canActivate(contexto({ headers: { authorization: 'Bearer abc' } })),
    ).rejects.toThrow(new UnauthorizedException('Token no proporcionado'));
    expect(jwtService.verifyAsync).not.toHaveBeenCalled();
  });

  it('renueva el token (sesión por inactividad) si ya pasó más de un minuto', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: 7,
      email: 'a@b.com',
      roles: [],
      sid: 'sid-1',
      huella: 'h',
      iat: Math.floor(Date.now() / 1000) - 120,
    });
    authService.validarSesion.mockResolvedValue(['Consulta']);

    await guard.canActivate(
      contexto({ headers: { cookie: 'declaranet_sesion=abc' } }),
    );

    expect(authService.ponerSesion).toHaveBeenCalledWith(
      response,
      expect.objectContaining({
        sub: 7,
        roles: ['Consulta'],
        sid: 'sid-1',
        huella: 'h',
      }),
    );
  });

  it('no renueva un token recién emitido', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: 7,
      email: 'a@b.com',
      roles: [],
      iat: Math.floor(Date.now() / 1000) - 10,
    });
    authService.validarSesion.mockResolvedValue([]);

    await guard.canActivate(
      contexto({ headers: { cookie: 'declaranet_sesion=abc' } }),
    );

    expect(authService.ponerSesion).not.toHaveBeenCalled();
  });
});
