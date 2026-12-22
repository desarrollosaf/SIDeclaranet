import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Request } from 'express';
import type { DeclaracionPdfService } from '../declaraciones-pdf/declaracion-pdf.service';
import type { DeclaracionAccesoService } from '../declaracion/declaracion-acceso.service';
import type { PlantillasService } from '../documentos/plantillas.service';
import { VistaDeclaracionController } from './vista-declaracion.controller';

describe('VistaDeclaracionController', () => {
  const acceso = { obtenerEditable: jest.fn() };
  const pdf = { generarHtml: jest.fn() };
  const plantillas = { imagenBase64: jest.fn() };
  const controlador = new VistaDeclaracionController(
    acceso as unknown as DeclaracionAccesoService,
    pdf as unknown as DeclaracionPdfService,
    plantillas as unknown as PlantillasService,
  );
  const req = { user: { sub: 7 } } as unknown as Request;

  beforeEach(() => {
    jest.resetAllMocks();
    acceso.obtenerEditable.mockResolvedValue({ id: 5, servidorPublicoId: 9 });
    pdf.generarHtml.mockResolvedValue({
      html: '<!doctype html><html><body><p>datos</p></body></html>',
      intereses: false,
    });
    plantillas.imagenBase64.mockReturnValue('data:img');
  });

  it('devuelve el HTML de la declaración propia con el encabezado dentro de body', async () => {
    const html = await controlador.vista(5, req);
    expect(acceso.obtenerEditable).toHaveBeenCalledWith(5, 7);
    expect(pdf.generarHtml).toHaveBeenCalledWith(9, 5);
    expect(plantillas.imagenBase64).toHaveBeenCalledWith('encabezado.jpg');
    expect(html).toContain('<body><img src="data:img"');
    expect(html).toContain('<p>datos</p></body>');
  });

  it.each([new NotFoundException(), new ConflictException()])(
    'propaga el error de acceso (ajena o ya enviada) sin armar nada',
    async (error) => {
      acceso.obtenerEditable.mockRejectedValue(error);
      await expect(controlador.vista(5, req)).rejects.toBe(error);
      expect(pdf.generarHtml).not.toHaveBeenCalled();
    },
  );
});
