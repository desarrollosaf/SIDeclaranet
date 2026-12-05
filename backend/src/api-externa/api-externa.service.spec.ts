import { NotFoundException } from '@nestjs/common';
import type { Aclaracion } from '../database/models/aclaracion.model';
import type { DocumentoSatAclaracion } from '../database/models/documento-sat-aclaracion.model';
import type { DocumentoSat } from '../database/models/documento-sat.model';
import type { ArchivosService } from '../documentos/archivos.service';
import { ApiExternaService } from './api-externa.service';

describe('ApiExternaService', () => {
  const documentoModel = { findByPk: jest.fn() };
  const aclaracionModel = { findByPk: jest.fn() };
  const documentoAclaracionModel = {
    findOne: jest.fn<Promise<unknown>, [{ where: Record<string, unknown> }]>(),
  };
  const declaranet = { query: jest.fn() };
  const principal = {
    query: jest.fn<Promise<unknown[]>, [string, Record<string, unknown>]>(),
  };
  const archivos = { descargar: jest.fn(), existe: jest.fn() };
  let servicio: ApiExternaService;

  beforeEach(() => {
    jest.resetAllMocks();
    servicio = new ApiExternaService(
      documentoModel as unknown as typeof DocumentoSat,
      aclaracionModel as unknown as typeof Aclaracion,
      documentoAclaracionModel as unknown as typeof DocumentoSatAclaracion,
      declaranet as never,
      principal as never,
      archivos as unknown as ArchivosService,
    );
  });

  it('get_file entrega el acuse por documento_sats.id', async () => {
    documentoModel.findByPk.mockResolvedValue({ ruta: 'documentosat/a.pdf' });
    await servicio.acuseFiscal(5);
    expect(archivos.descargar).toHaveBeenCalledWith(
      'documentosat/a.pdf',
      'inline',
    );
    documentoModel.findByPk.mockResolvedValue(null);
    await expect(servicio.acuseFiscal(6)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('get_file/aclaracion entrega el PDF de la aclaración por aclaraciones.id', async () => {
    aclaracionModel.findByPk.mockResolvedValue({ id: 9 });
    documentoAclaracionModel.findOne.mockResolvedValue({
      ruta: 'documentosat/b.pdf',
    });
    await servicio.archivoAclaracion(9);
    expect(documentoAclaracionModel.findOne.mock.calls[0][0]).toMatchObject({
      where: { aclaracionId: 9 },
    });
    expect(archivos.descargar).toHaveBeenCalledWith(
      'documentosat/b.pdf',
      'inline',
    );
    aclaracionModel.findByPk.mockResolvedValue(null);
    await expect(servicio.archivoAclaracion(1)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('faltantes/fiscal solo lista acuses que no existen, con las llaves del sistema anterior', async () => {
    declaranet.query.mockResolvedValue([
      {
        ruta: 'documentosat/si.pdf',
        declaracion: 1,
        servidor_publico_id: 10,
        obligado: 1,
        fecha_envio: '2026-05-02',
        movimiento: 'INICIAL',
      },
      {
        ruta: 'documentosat/no.pdf',
        declaracion: 2,
        servidor_publico_id: 11,
        obligado: 1,
        fecha_envio: null,
        movimiento: 'MODIFICACIÓN',
      },
    ]);
    archivos.existe.mockImplementation((r: string) =>
      Promise.resolve(r.endsWith('si.pdf')),
    );
    principal.query.mockResolvedValue([
      {
        id: 11,
        nombre: 'ANA',
        primer_apellido: 'RUIZ',
        segundo_apellido: 'PEREZ',
        cargo: 'ASESOR',
      },
    ]);
    expect(await servicio.faltantesFiscal()).toEqual([
      {
        servidor_publico: 'ANA RUIZ  PEREZ',
        cargo: 'ASESOR',
        declaracion: 2,
        obligado: 1,
        movimiento: 'MODIFICACIÓN',
        fecha_envio: null,
        ruta: 'documentosat/no.pdf',
      },
    ]);
    expect(principal.query.mock.calls[0][1]).toMatchObject({
      replacements: { ids: [11] },
    });
  });

  it('faltantes/fiscal sin faltantes no consulta el padrón', async () => {
    declaranet.query.mockResolvedValue([]);
    expect(await servicio.faltantesFiscal()).toEqual([]);
    expect(principal.query).not.toHaveBeenCalled();
  });
});
