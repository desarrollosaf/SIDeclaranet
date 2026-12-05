import { BadRequestException, HttpException } from '@nestjs/common';
import type { Request } from 'express';
import { ContrasenaController } from './contrasena.controller';
import { ContrasenaService } from './contrasena.service';

describe('ContrasenaController', () => {
  const servicio = {
    solicitar: jest.fn(),
    verificar: jest.fn(),
    restablecer: jest.fn(),
    cambiar: jest.fn(),
  };
  const limiteOlvide = { verificar: jest.fn(), registrarFallo: jest.fn() };
  const limiteCambio = {
    verificar: jest.fn(),
    registrarFallo: jest.fn(),
    reiniciar: jest.fn(),
  };
  const req = { ip: '10.0.0.1', user: { sub: 9 } } as unknown as Request;
  let controlador: ContrasenaController;

  beforeEach(() => {
    jest.clearAllMocks();
    controlador = new ContrasenaController(
      servicio as unknown as ContrasenaService,
      limiteOlvide as never,
      limiteCambio as never,
    );
  });

  it('olvide: revisa el límite, cuenta la solicitud y llama al servicio', async () => {
    servicio.solicitar.mockResolvedValue({ mensaje: 'ok' });
    await controlador.olvide({ email: 'a@b.mx' }, req);
    expect(limiteOlvide.verificar).toHaveBeenCalledWith('10.0.0.1', 'a@b.mx');
    expect(limiteOlvide.registrarFallo).toHaveBeenCalledWith(
      '10.0.0.1',
      'a@b.mx',
    );
    expect(servicio.solicitar).toHaveBeenCalledWith('a@b.mx');
  });

  it('olvide: con el límite agotado no llama al servicio', async () => {
    limiteOlvide.verificar.mockImplementationOnce(() => {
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
    );
    expect(servicio.cambiar).toHaveBeenCalledWith(9, 'a', 'nueva1234');
    expect(limiteCambio.reiniciar).toHaveBeenCalledWith('9');
  });

  it('cambiar cuenta como fallo una contraseña actual incorrecta', async () => {
    servicio.cambiar.mockRejectedValue(new BadRequestException('x'));
    await expect(
      controlador.cambiar(
        { actual: 'a', password: 'nueva1234', confirmarPassword: 'nueva1234' },
        req,
      ),
    ).rejects.toThrow();
    expect(limiteCambio.registrarFallo).toHaveBeenCalledWith('10.0.0.1', '9');
  });
});
