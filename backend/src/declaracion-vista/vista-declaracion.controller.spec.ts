import { Script } from 'node:vm';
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
      html: '<!doctype html><html><head></head><body><p>datos</p></body></html>',
      intereses: false,
    });
    plantillas.imagenBase64.mockReturnValue('data:img');
  });

  it('presenta el previo como hoja A4 con el encabezado y los estilos dentro', async () => {
    const html = await controlador.vista(5, req);
    expect(acceso.obtenerEditable).toHaveBeenCalledWith(5, 7);
    expect(pdf.generarHtml).toHaveBeenCalledWith(9, 5);
    expect(plantillas.imagenBase64).toHaveBeenCalledWith('encabezado.jpg');
    // La hoja envuelve el contenido y el encabezado va dentro, en su posición del PDF.
    expect(html).toContain('<body><div class="hoja">');
    expect(html).toContain('<div class="hoja-enc"><img src="data:img"');
    expect(html).toContain('.hoja{');
    // El contenido queda visible en la hoja continua; el paginador la sustituye si puede correr.
    expect(html).toContain(
      '<div class="contenido"><p>datos</p></div></div><script>',
    );
    expect(html).not.toContain('display:none');
    expect(html).toContain('.pagina{');
    expect(html).toContain("'Página '+(n+1)+'/'+total");
  });

  it('el paginador es JavaScript válido', async () => {
    const html = await controlador.vista(5, req);
    const codigo = html.split('<script>')[1].split('</script>')[0];
    expect(() => new Script(codigo)).not.toThrow();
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
