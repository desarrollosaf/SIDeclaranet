import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Request } from 'express';
import type { DeclaracionAccesoService } from '../declaracion/declaracion-acceso.service';
import { DeclaracionPdfController } from './declaracion-pdf.controller';
import type { DeclaracionPdfService } from './declaracion-pdf.service';

describe('DeclaracionPdfController', () => {
  const servicio = { generar: jest.fn() };
  const acceso = { obtenerPropia: jest.fn() };
  const controlador = new DeclaracionPdfController(
    acceso as unknown as DeclaracionAccesoService,
    servicio as unknown as DeclaracionPdfService,
  );
  const req = { user: { sub: 7 } } as unknown as Request;

  beforeEach(() => {
    jest.resetAllMocks();
    servicio.generar.mockResolvedValue(Buffer.from('%PDF-1.4'));
  });

  it('devuelve el PDF en línea de una declaración propia y enviada', async () => {
    acceso.obtenerPropia.mockResolvedValue({
      id: 8,
      servidorPublicoId: 3,
      estatusDeclaracionId: 3,
      fechaEnvio: '2026-05-10',
    });
    const respuesta = await controlador.pdf(8, req);
    expect(acceso.obtenerPropia).toHaveBeenCalledWith(8, 7);
    expect(servicio.generar).toHaveBeenCalledWith(3, 8);
    expect(respuesta.getHeaders().type).toBe('application/pdf');
    expect(respuesta.getHeaders().disposition).toContain('inline');
    expect(respuesta.getHeaders().disposition).toContain('declaracion.pdf');
  });

  it('409 si la declaración no se ha enviado', async () => {
    acceso.obtenerPropia.mockResolvedValue({
      id: 8,
      servidorPublicoId: 3,
      estatusDeclaracionId: 1,
      fechaEnvio: null,
    });
    await expect(controlador.pdf(8, req)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(servicio.generar).not.toHaveBeenCalled();
  });

  it('404 si la declaración es de otro (no genera nada)', async () => {
    acceso.obtenerPropia.mockRejectedValue(new NotFoundException());
    await expect(controlador.pdf(8, req)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(servicio.generar).not.toHaveBeenCalled();
  });
});
