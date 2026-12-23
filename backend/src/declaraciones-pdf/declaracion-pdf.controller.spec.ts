import { ConflictException, NotFoundException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { DeclaracionAccesoService } from '../declaracion/declaracion-acceso.service';
import { DeclaracionPdfController } from './declaracion-pdf.controller';
import type { DeclaracionPdfService } from './declaracion-pdf.service';

describe('DeclaracionPdfController', () => {
  const servicio = { generar: jest.fn() };
  const acceso = { obtenerPropia: jest.fn() };
  const config = { get: jest.fn() };
  const controlador = new DeclaracionPdfController(
    acceso as unknown as DeclaracionAccesoService,
    servicio as unknown as DeclaracionPdfService,
    config as unknown as ConfigService,
  );
  const req = { user: { sub: 7 } } as unknown as Request;
  const enviada = (extra = {}) => ({
    id: 8,
    servidorPublicoId: 3,
    tipoMovimientoId: 1,
    estatusDeclaracionId: 3,
    fechaEnvio: '2026-05-10',
    ...extra,
  });

  beforeEach(() => {
    jest.resetAllMocks();
    servicio.generar.mockResolvedValue(Buffer.from('%PDF-1.4'));
    config.get.mockReturnValue(null);
  });

  it('devuelve el PDF en línea de una declaración propia y enviada', async () => {
    acceso.obtenerPropia.mockResolvedValue(enviada());
    const respuesta = await controlador.pdf(8, req);
    expect(acceso.obtenerPropia).toHaveBeenCalledWith(8, 7);
    expect(servicio.generar).toHaveBeenCalledWith(3, 8, true);
    expect(respuesta.getHeaders().type).toBe('application/pdf');
    expect(respuesta.getHeaders().disposition).toContain('inline');
    expect(respuesta.getHeaders().disposition).toContain('declaracion.pdf');
  });

  it('sin enviar también se muestra, como vista previa', async () => {
    acceso.obtenerPropia.mockResolvedValue(
      enviada({ estatusDeclaracionId: 1, fechaEnvio: null }),
    );
    await controlador.pdf(8, req);
    expect(servicio.generar).toHaveBeenCalledWith(3, 8, false);
  });

  it('modificación enviada antes de la fecha límite: 409 con el texto del sistema anterior', async () => {
    config.get.mockReturnValue('2999-05-01');
    acceso.obtenerPropia.mockResolvedValue(enviada({ tipoMovimientoId: 3 }));
    await expect(controlador.pdf(8, req)).rejects.toThrow(
      'Podrá visualizar su declaración a partir del 1 de mayo de 2999',
    );
    await expect(controlador.pdf(8, req)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(servicio.generar).not.toHaveBeenCalled();
  });

  it('pasada la fecha límite, o en otros tipos, sí se muestra', async () => {
    config.get.mockReturnValue('2000-05-01');
    acceso.obtenerPropia.mockResolvedValue(enviada({ tipoMovimientoId: 3 }));
    await controlador.pdf(8, req);
    config.get.mockReturnValue('2999-05-01');
    acceso.obtenerPropia.mockResolvedValue(enviada({ tipoMovimientoId: 4 }));
    await controlador.pdf(8, req);
    expect(servicio.generar).toHaveBeenCalledTimes(2);
  });

  it('404 si la declaración es de otro (no genera nada)', async () => {
    acceso.obtenerPropia.mockRejectedValue(new NotFoundException());
    await expect(controlador.pdf(8, req)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(servicio.generar).not.toHaveBeenCalled();
  });
});
