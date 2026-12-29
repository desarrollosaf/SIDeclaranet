import { BadRequestException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { Op } from 'sequelize';
import type { ArchivoSubido } from '../common/archivo-subido';
import type { DocumentoSat } from '../database/models/documento-sat.model';
import { TurnosDeclaracionService } from '../declaracion/turnos-declaracion.service';
import type { ArchivosService } from '../documentos/archivos.service';
import { FiscalService, MENSAJE_FALTA_ACUSE } from './fiscal.service';

const pdf = (contenido = '%PDF-1.7 acuse\n%%EOF'): ArchivoSubido => ({
  buffer: Buffer.from(contenido, 'latin1'),
  originalname: 'acuse.pdf',
  mimetype: 'application/pdf',
  size: contenido.length,
});

describe('FiscalService', () => {
  const documentoModel = {
    findOne: jest.fn(),
    create: jest.fn(),
    count: jest.fn(),
  };
  const archivos = {
    existe: jest.fn(),
    guardar: jest.fn<Promise<string>, [string, string, Buffer]>(),
    eliminar: jest.fn(),
    descargar: jest.fn(),
    cabecera: jest.fn(),
  };
  const config = { get: jest.fn().mockReturnValue(10) };
  let servicio: FiscalService;

  const fila = (datos: Partial<DocumentoSat>) => ({
    ...datos,
    update: jest.fn(),
  });

  beforeEach(() => {
    jest.resetAllMocks();
    config.get.mockReturnValue(10);
    documentoModel.count.mockResolvedValue(0);
    servicio = new FiscalService(
      documentoModel as unknown as typeof DocumentoSat,
      archivos as unknown as ArchivosService,
      config as unknown as ConfigService,
      new TurnosDeclaracionService(),
    );
    archivos.guardar.mockResolvedValue('documentosat/nuevo.pdf');
  });

  it('obligado con PDF: guarda el archivo en documentosat/ y crea la fila', async () => {
    documentoModel.findOne.mockResolvedValue(null);
    const r = await servicio.guardar(4, true, pdf());
    expect(archivos.guardar.mock.calls[0][0]).toBe('documentosat');
    expect(archivos.guardar.mock.calls[0][1]).toMatch(/^[\w-]+\.pdf$/);
    expect(documentoModel.create).toHaveBeenCalledWith({
      declaracionId: 4,
      requiereCargarEvidencia: true,
      ruta: 'documentosat/nuevo.pdf',
    });
    expect(r).toEqual({
      requiereCargarEvidencia: true,
      tieneArchivo: true,
      archivoPerdido: false,
    });
  });

  it('obligado sin PDF y sin archivo anterior: 400', async () => {
    documentoModel.findOne.mockResolvedValue(null);
    archivos.existe.mockResolvedValue(false);
    await expect(servicio.guardar(4, true, undefined)).rejects.toThrow(
      MENSAJE_FALTA_ACUSE,
    );
    expect(documentoModel.create).not.toHaveBeenCalled();
  });

  it('obligado sin PDF nuevo conserva el anterior', async () => {
    const existente = fila({ ruta: 'documentosat/viejo.pdf' });
    documentoModel.findOne.mockResolvedValue(existente);
    archivos.existe.mockResolvedValue(true);
    await servicio.guardar(4, true, undefined);
    expect(existente.update).toHaveBeenCalledWith({
      requiereCargarEvidencia: true,
      ruta: 'documentosat/viejo.pdf',
    });
    expect(archivos.eliminar).not.toHaveBeenCalled();
  });

  it('rechaza un archivo que no es PDF sin guardar nada', async () => {
    documentoModel.findOne.mockResolvedValue(null);
    await expect(
      servicio.guardar(4, true, pdf('PK\u0003\u0004')),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(archivos.guardar).not.toHaveBeenCalled();
  });

  it('reemplazar el PDF borra el anterior después de guardar', async () => {
    const existente = fila({ ruta: 'documentosat/viejo.pdf' });
    documentoModel.findOne.mockResolvedValue(existente);
    await servicio.guardar(4, true, pdf());
    expect(existente.update).toHaveBeenCalled();
    expect(archivos.eliminar).toHaveBeenCalledWith('documentosat/viejo.pdf');
  });

  it('no obligado: quita la ruta y borra el archivo', async () => {
    const existente = fila({ ruta: 'documentosat/viejo.pdf' });
    documentoModel.findOne.mockResolvedValue(existente);
    const r = await servicio.guardar(4, false, pdf());
    expect(existente.update).toHaveBeenCalledWith({
      requiereCargarEvidencia: false,
      ruta: null,
    });
    expect(archivos.guardar).not.toHaveBeenCalled();
    expect(archivos.eliminar).toHaveBeenCalledWith('documentosat/viejo.pdf');
    expect(r).toEqual({
      requiereCargarEvidencia: false,
      tieneArchivo: false,
      archivoPerdido: false,
    });
  });

  it('capturada: sin fila no; no obligado sí; obligado solo si el archivo existe', async () => {
    documentoModel.findOne.mockResolvedValueOnce(null);
    expect(await servicio.capturada(4)).toBe(false);
    documentoModel.findOne.mockResolvedValueOnce(
      fila({ requiereCargarEvidencia: false }),
    );
    expect(await servicio.capturada(4)).toBe(true);
    documentoModel.findOne.mockResolvedValueOnce(
      fila({ requiereCargarEvidencia: true, ruta: 'documentosat/x.pdf' }),
    );
    archivos.existe.mockResolvedValueOnce(false);
    expect(await servicio.capturada(4)).toBe(false);
  });

  it('obtener: distingue el acuse perdido del que nunca se adjuntó', async () => {
    archivos.existe.mockResolvedValue(false);
    documentoModel.findOne.mockResolvedValueOnce(
      fila({ requiereCargarEvidencia: true, ruta: 'documentosat/x.pdf' }),
    );
    expect(await servicio.obtener(4)).toEqual({
      requiereCargarEvidencia: true,
      tieneArchivo: false,
      archivoPerdido: true,
    });
    documentoModel.findOne.mockResolvedValueOnce(
      fila({ requiereCargarEvidencia: true, ruta: null }),
    );
    expect((await servicio.obtener(4)).archivoPerdido).toBe(false);
    documentoModel.findOne.mockResolvedValueOnce(
      fila({ requiereCargarEvidencia: false, ruta: 'documentosat/x.pdf' }),
    );
    expect((await servicio.obtener(4)).archivoPerdido).toBe(false);
  });

  it('usa siempre el acuse de id mayor', async () => {
    documentoModel.findOne.mockResolvedValue(null);
    await servicio.obtener(4);
    expect(documentoModel.findOne).toHaveBeenCalledWith({
      where: { declaracionId: 4 },
      order: [['id', 'DESC']],
    });
  });

  it('no borra el archivo anterior si otra fila usa la misma ruta', async () => {
    documentoModel.findOne.mockResolvedValue(
      fila({ id: 8, ruta: 'documentosat/viejo.pdf' }),
    );
    documentoModel.count.mockResolvedValue(1);
    await servicio.guardar(4, true, pdf());
    expect(documentoModel.count).toHaveBeenCalledWith({
      where: { ruta: 'documentosat/viejo.pdf', id: { [Op.ne]: 8 } },
    });
    expect(archivos.eliminar).not.toHaveBeenCalled();
  });

  it.each([
    ['%PDF-1.4', 'application/pdf', 'pdf'],
    ['\xff\xd8\xff\xe0', 'image/jpeg', 'jpg'],
    ['\x89PNG\r\n\x1a\n', 'image/png', 'png'],
    ['GIF89a..', 'image/gif', 'gif'],
  ])(
    'sin extensión conocida reconoce %j por su contenido',
    async (bytes, tipo, ext) => {
      for (const ruta of ['documentosat/acuse', 'documentosat/acuse.bin']) {
        documentoModel.findOne.mockResolvedValue(fila({ ruta }));
        archivos.cabecera.mockResolvedValue(Buffer.from(bytes, 'latin1'));
        await servicio.descargar(4);
        expect(archivos.descargar).toHaveBeenLastCalledWith(ruta, 'inline', {
          tipo,
          nombre: `acuse.${ext}`,
        });
      }
    },
  );

  it('un contenido no reconocido se descarga como antes', async () => {
    documentoModel.findOne.mockResolvedValue(
      fila({ ruta: 'documentosat/acuse.bin' }),
    );
    archivos.cabecera.mockResolvedValue(Buffer.from('PK\x03\x04', 'latin1'));
    await servicio.descargar(4);
    expect(archivos.descargar).toHaveBeenCalledWith(
      'documentosat/acuse.bin',
      'attachment',
    );
  });

  it.each([
    ['x.pdf', 'inline'],
    ['x.JPG', 'inline'],
    ['x.png', 'inline'],
    ['x.docx', 'attachment'],
    ['x.doc', 'attachment'],
    ['x.html', 'attachment'],
  ])('descargar %s va como %s', async (nombre, disposicion) => {
    const ruta = `documentosat/${nombre}`;
    documentoModel.findOne.mockResolvedValue(fila({ ruta }));
    await servicio.descargar(4);
    expect(archivos.descargar).toHaveBeenCalledWith(ruta, disposicion);
  });
});
