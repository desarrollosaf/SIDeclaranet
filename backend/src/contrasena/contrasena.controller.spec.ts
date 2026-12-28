import { BadRequestException, HttpException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from '../auth/auth.service';
import { ContrasenaController } from './contrasena.controller';
import { ContrasenaService } from './contrasena.service';

describe('ContrasenaController', () => {
  const servicio = {
    solicitar: jest.fn(),
    verificar: jest.fn(),
    restablecer: jest.fn(),
    cambiar: jest.fn(),
  };
  const liberar = jest.fn();
  const limiteOlvide = { reservar: jest.fn() };
  const limiteCambio = { reservar: jest.fn(), reiniciar: jest.fn() };
  const auth = { sesionTrasCambioDeContrasena: jest.fn() };
  const res = {} as Response;
  const req = { ip: '10.0.0.1', user: { sub: 9 } } as unknown as Request;
  let controlador: ContrasenaController;

  beforeEach(() => {
    jest.clearAllMocks();
    limiteOlvide.reservar.mockReturnValue(liberar);
    limiteCambio.reservar.mockReturnValue(liberar);
    controlador = new ContrasenaController(
      servicio as unknown as ContrasenaService,
      limiteOlvide as never,
      limiteCambio as never,
      auth as unknown as AuthService,
    );
  });

  it('olvide: revisa el límite, cuenta la solicitud y llama al servicio', async () => {
    servicio.solicitar.mockResolvedValue({ mensaje: 'ok' });
    await controlador.olvide({ email: 'a@b.mx' }, req);
    expect(limiteOlvide.reservar).toHaveBeenCalledWith('10.0.0.1', 'a@b.mx');
    expect(liberar).not.toHaveBeenCalled();
    expect(servicio.solicitar).toHaveBeenCalledWith('a@b.mx');
  });

  it('olvide: con el límite agotado no llama al servicio', async () => {
    limiteOlvide.reservar.mockImplementationOnce(() => {
      throw new HttpException('x', 429);
    });
    await expect(
      controlador.olvide({ email: 'a@b.mx' }, req),
    ).rejects.toThrow();
    expect(servicio.solicitar).not.toHaveBeenCalled();
  });

  it('restablecer pasa token y contraseña', async () => {
    await controlador.restablecer({
      token: 't',
      password: 'nueva1234',
      confirmarPassword: 'nueva1234',
    });
    expect(servicio.restablecer).toHaveBeenCalledWith('t', 'nueva1234');
  });

  it('cambiar usa el usuario de la sesión y reinicia el contador al acertar', async () => {
    servicio.cambiar.mockResolvedValue({ mensaje: 'ok' });
    await controlador.cambiar(
      { actual: 'a', password: 'nueva1234', confirmarPassword: 'nueva1234' },
      req,
      res,
    );
    expect(servicio.cambiar).toHaveBeenCalledWith(9, 'a', 'nueva1234');
    expect(liberar).toHaveBeenCalled();
    expect(limiteCambio.reiniciar).toHaveBeenCalledWith('9');
  });

  it('cambiar renueva la cookie para que esta sesión siga abierta', async () => {
    servicio.cambiar.mockResolvedValue({ mensaje: 'ok' });
    await expect(
      controlador.cambiar(
        { actual: 'a', password: 'nueva1234', confirmarPassword: 'nueva1234' },
        req,
        res,
      ),
    ).resolves.toEqual({ mensaje: 'ok' });
    expect(auth.sesionTrasCambioDeContrasena).toHaveBeenCalledWith(res, {
      sub: 9,
    });
  });

  it('cambiar cuenta como fallo una contraseña actual incorrecta', async () => {
    servicio.cambiar.mockRejectedValue(new BadRequestException('x'));
    await expect(
      controlador.cambiar(
        { actual: 'a', password: 'nueva1234', confirmarPassword: 'nueva1234' },
        req,
        res,
      ),
    ).rejects.toThrow();
    expect(auth.sesionTrasCambioDeContrasena).not.toHaveBeenCalled();
    expect(limiteCambio.reservar).toHaveBeenCalledWith('10.0.0.1', '9');
    expect(liberar).not.toHaveBeenCalled();
  });

  it('cambiar no cuenta como fallo otros errores', async () => {
    servicio.cambiar.mockRejectedValue(new HttpException('x', 503));
    await expect(
      controlador.cambiar(
        { actual: 'a', password: 'nueva1234', confirmarPassword: 'nueva1234' },
        req,
        res,
      ),
    ).rejects.toThrow();
    expect(liberar).toHaveBeenCalled();
  });
});
