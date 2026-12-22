import { HttpException } from '@nestjs/common';
import type { Request } from 'express';
import { LimiteIntentosService } from '../auth/limite-intentos.service';
import { SolicitudController } from './solicitud.controller';
import { SolicitudService } from './solicitud.service';

describe('SolicitudController', () => {
  const servicio = { solicitar: jest.fn(), detalle: jest.fn(), pdf: jest.fn() };
  const liberar = jest.fn();
  const limite = { reservar: jest.fn() };
  const dto = { email: 'ana@correo.com' };
  const req = { ip: '10.0.0.1' } as Request;
  let controlador: SolicitudController;

  beforeEach(() => {
    jest.clearAllMocks();
    limite.reservar.mockReturnValue(liberar);
    controlador = new SolicitudController(
      servicio as unknown as SolicitudService,
      limite as never,
    );
  });

  it('reserva el intento y nunca lo libera', async () => {
    servicio.solicitar.mockResolvedValue({ mensaje: 'ok' });
    await expect(controlador.solicitar(dto, req)).resolves.toEqual({
      mensaje: 'ok',
    });
    expect(limite.reservar).toHaveBeenCalledWith('10.0.0.1', 'ana@correo.com');
    expect(servicio.solicitar).toHaveBeenCalledWith('ana@correo.com');
    expect(liberar).not.toHaveBeenCalled();
  });

  it('tampoco libera si el servicio falla', async () => {
    servicio.solicitar.mockRejectedValue(new HttpException('x', 500));
    await expect(controlador.solicitar(dto, req)).rejects.toThrow();
    expect(liberar).not.toHaveBeenCalled();
  });

  it('responde 429 en la sexta solicitud del mismo correo', async () => {
    servicio.solicitar.mockResolvedValue({ mensaje: 'ok' });
    const real = new LimiteIntentosService({ get: () => undefined } as never);
    controlador = new SolicitudController(
      servicio as unknown as SolicitudService,
      real,
    );
    for (let i = 0; i < 5; i++) await controlador.solicitar(dto, req);
    await expect(controlador.solicitar(dto, req)).rejects.toMatchObject({
      status: 429,
    });
    expect(servicio.solicitar).toHaveBeenCalledTimes(5);
  });

  it('no llama al servicio si el límite de intentos se agotó', async () => {
    limite.reservar.mockImplementationOnce(() => {
      throw new HttpException('demasiados', 429);
    });
    await expect(controlador.solicitar(dto, req)).rejects.toThrow('demasiados');
    expect(servicio.solicitar).not.toHaveBeenCalled();
  });

  it('delega el detalle en el servicio', () => {
    servicio.detalle.mockReturnValue('detalle');
    expect(controlador.detalle('tok')).toBe('detalle');
    expect(servicio.detalle).toHaveBeenCalledWith('tok');
  });

  it('devuelve el PDF del enlace como archivo en línea', async () => {
    servicio.pdf.mockResolvedValue(Buffer.from('%PDF-1.4'));
    const archivo = await controlador.pdf('tok');
    expect(servicio.pdf).toHaveBeenCalledWith('tok');
    expect(archivo.getHeaders().type).toBe('application/pdf');
    expect(archivo.getHeaders().disposition).toContain('inline');
  });
});
