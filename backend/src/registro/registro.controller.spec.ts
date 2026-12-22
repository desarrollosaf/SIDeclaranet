import {
  ConflictException,
  HttpException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Request } from 'express';
import { RegistroDto } from './dto/registro.dto';
import { RegistroController } from './registro.controller';
import { RegistroService } from './registro.service';

describe('RegistroController', () => {
  const servicio = { registrar: jest.fn() };
  const liberar = jest.fn();
  const limite = { reservar: jest.fn() };
  const dto = { email: 'ana@correo.com' } as RegistroDto;
  const req = { ip: '10.0.0.1' } as Request;
  let controlador: RegistroController;

  beforeEach(() => {
    jest.clearAllMocks();
    limite.reservar.mockReturnValue(liberar);
    controlador = new RegistroController(
      servicio as unknown as RegistroService,
      limite as never,
    );
  });

  it('registra y no cuenta fallo si todo sale bien', async () => {
    servicio.registrar.mockResolvedValue({ mensaje: 'ok' });
    await expect(controlador.registrar(dto, req)).resolves.toEqual({
      mensaje: 'ok',
    });
    expect(limite.reservar).toHaveBeenCalledWith('10.0.0.1', 'ana@correo.com');
    expect(liberar).toHaveBeenCalled();
  });

  it.each([new UnprocessableEntityException('x'), new ConflictException('x')])(
    'cuenta como fallo un %s',
    async (error) => {
      servicio.registrar.mockRejectedValue(error);
      await expect(controlador.registrar(dto, req)).rejects.toBe(error);
      expect(limite.reservar).toHaveBeenCalledWith(
        '10.0.0.1',
        'ana@correo.com',
      );
      expect(liberar).not.toHaveBeenCalled();
    },
  );

  it('no cuenta como fallo otros errores', async () => {
    servicio.registrar.mockRejectedValue(new HttpException('x', 500));
    await expect(controlador.registrar(dto, req)).rejects.toThrow();
    expect(liberar).toHaveBeenCalled();
  });
});
