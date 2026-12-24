import { BadRequestException, ConflictException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { ArchivoSubido } from '../common/archivo-subido';
import type { Aclaracion } from '../database/models/aclaracion.model';
import type { Declaracion } from '../database/models/declaracion.model';
import type { DocumentoSatAclaracion } from '../database/models/documento-sat-aclaracion.model';
import type { PeriodoAclaracion } from '../database/models/periodo-aclaracion.model';
import type { DeclaracionPdfService } from '../declaraciones-pdf/declaracion-pdf.service';
import type { ArchivosService } from '../documentos/archivos.service';
import {
  AclaracionesService,
  fechaHora,
  MENSAJE_ACLARACION_ENVIADA,
  MENSAJE_FUERA_DE_PERIODO,
  MENSAJE_SECCION_NO_APLICA,
  MENSAJE_SECCION_SIN_DATOS,
} from './aclaraciones.service';

const pdf: ArchivoSubido = {
  buffer: Buffer.from('%PDF-1.7 aclaracion\n%%EOF', 'latin1'),
  originalname: 'a.pdf',
  mimetype: 'application/pdf',
  size: 20,
};

describe('AclaracionesService', () => {
  type Fila = Record<string, unknown>;
  const aclaracionModel = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn<Promise<Fila>, [Fila]>(),
  };
  const documentoModel = { findOne: jest.fn(), create: jest.fn() };
  const periodoModel = {
    findOne: jest.fn<Promise<Fila | null>, [{ where: Fila }]>(),
  };
  const declaranet = { query: jest.fn() };
  const principal = { query: jest.fn() };
  const archivos = {
    existe: jest.fn(),
    guardar: jest.fn<Promise<string>, [string, string, Buffer]>(),
    eliminar: jest.fn(),
    descargar: jest.fn(),
  };
  const pdfDeclaracion = {
    precalentarCache: jest.fn<Promise<void>, [number, number]>(),
  };
  let servicio: AclaracionesService;

  const declaracion = (extra: Partial<Declaracion> = {}) =>
    ({
      id: 50,
      servidorPublicoId: 9,
      tipoMovimientoId: 3,
      fechaDeclaracion: '2026-05-01',
      estatusDeclaracionId: 3,
      fechaEnvio: '2026-05-20',
      fechaEnvioAclaracion: null,
      nivelCargo: '30-1',
      update: jest.fn(),
      ...extra,
    }) as unknown as Declaracion;

  /** Registros por tabla que devuelve la consulta de la sección. */
  const conRegistros = (porTabla: Record<string, number[]>) =>
    declaranet.query.mockImplementation((sql: string) => {
      const tabla = /FROM `(\w+)`/.exec(sql)?.[1] ?? '';
      if (sql.startsWith('SELECT 1')) return Promise.resolve([]);
      return Promise.resolve((porTabla[tabla] ?? []).map((id) => ({ id })));
    });

  beforeEach(() => {
    jest.resetAllMocks();
    servicio = new AclaracionesService(
      aclaracionModel as unknown as typeof Aclaracion,
      documentoModel as unknown as typeof DocumentoSatAclaracion,
      periodoModel as unknown as typeof PeriodoAclaracion,
      declaranet as never,
      principal as never,
      archivos as unknown as ArchivosService,
      { get: jest.fn().mockReturnValue(10) } as unknown as ConfigService,
      pdfDeclaracion as unknown as DeclaracionPdfService,
    );
    pdfDeclaracion.precalentarCache.mockResolvedValue(undefined);
    periodoModel.findOne.mockResolvedValue({ id: 1 });
    aclaracionModel.findAll.mockResolvedValue([]);
    archivos.guardar.mockResolvedValue('documentosat/acl.pdf');
  });

  describe('estado', () => {
    it('enviada si ya tiene fecha de envío de aclaración', async () => {
      expect(
        await servicio.estado(
          declaracion({ fechaEnvioAclaracion: '2026-06-02' }),
        ),
      ).toBe('enviada');
    });

    it('no disponible si la declaración no se ha enviado', async () => {
      expect(
        await servicio.estado(
          declaracion({ estatusDeclaracionId: 1, fechaEnvio: null }),
        ),
      ).toBe('no-disponible');
      expect(periodoModel.findOne).not.toHaveBeenCalled();
    });

    it('disponible solo con un periodo vigente para su tipo y fecha', async () => {
      expect(await servicio.estado(declaracion(), '2026-06-05')).toBe(
        'disponible',
      );
      const where = periodoModel.findOne.mock.calls[0][0].where;
      expect(where.tipoMovimientoId).toBe(3);
      periodoModel.findOne.mockResolvedValue(null);
      expect(await servicio.estado(declaracion(), '2026-07-01')).toBe(
        'no-disponible',
      );
    });
  });

  it('listar omite las secciones que no aplican (reducida y modificación)', async () => {
    conRegistros({});
    const r = await servicio.listar(declaracion({ nivelCargo: '10' }));
    const claves = r.secciones.map((s) => s.clave);
    expect(claves).toContain('datos-generales');
    expect(claves).not.toContain('bienes-inmuebles');
    expect(claves).not.toContain('fue-servidor-publico');
    expect(r.estado).toBe('disponible');
  });

  it('listar de intereses (tipo 5) solo trae secciones de intereses', async () => {
    conRegistros({});
    const r = await servicio.listar(declaracion({ tipoMovimientoId: 5 }));
    expect(r.secciones.map((s) => s.clave)).not.toContain('datos-generales');
    expect(r.secciones.map((s) => s.clave)).toContain('viajes');
  });

  it('guardar crea la aclaración con el id del primer registro de la sección', async () => {
    conRegistros({ vehiculos: [71, 72] });
    aclaracionModel.findAll.mockResolvedValue([]);
    aclaracionModel.findOne.mockResolvedValue(null);
    aclaracionModel.create.mockResolvedValue({ id: 900 });
    await servicio.guardar(declaracion(), 'vehiculos', 'Se vendió', undefined);
    expect(aclaracionModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        aclaracionableId: 71,
        aclaracionableType: 'App\\Vehiculo',
        observaciones: 'Se vendió',
      }),
    );
  });

  it('guardar toca updated_at de la declaración para refrescar el PDF guardado', async () => {
    conRegistros({ vehiculos: [71] });
    aclaracionModel.findAll.mockResolvedValue([]);
    aclaracionModel.findOne.mockResolvedValue(null);
    aclaracionModel.create.mockResolvedValue({ id: 900 });
    await servicio.guardar(declaracion(), 'vehiculos', 'Se vendió', undefined);
    const llamadas = declaranet.query.mock.calls as [
      string,
      { replacements: Record<string, unknown> },
    ][];
    const toque = llamadas.find(([sql]) =>
      /UPDATE declaraciones SET updated_at/.test(sql),
    );
    expect(toque).toBeDefined();
    expect(toque?.[1].replacements).toMatchObject({ id: 50 });
  });

  it('guardar actualiza la existente del primer registro que la tenga', async () => {
    conRegistros({ vehiculos: [71, 72] });
    const existente = { id: 5, aclaracionableId: 72, update: jest.fn() };
    aclaracionModel.findAll.mockResolvedValue([existente]);
    await servicio.guardar(declaracion(), 'vehiculos', 'Nuevo', undefined);
    expect(existente.update).toHaveBeenCalledWith(
      expect.objectContaining({ observaciones: 'Nuevo' }),
    );
    expect(aclaracionModel.create).not.toHaveBeenCalled();
  });

  it('sin registros usa el id de la declaración si el sistema anterior lo hacía', async () => {
    conRegistros({});
    aclaracionModel.findOne.mockResolvedValue(null);
    aclaracionModel.create.mockResolvedValue({ id: 901 });
    await servicio.guardar(declaracion(), 'viajes', 'Ninguno', undefined);
    expect(aclaracionModel.create.mock.calls[0][0]).toMatchObject({
      aclaracionableId: 50,
      aclaracionableType: 'App\\Viajes',
    });
  });

  it('datos generales cuelga de la declaración', async () => {
    conRegistros({});
    aclaracionModel.create.mockResolvedValue({ id: 902 });
    await servicio.guardar(declaracion(), 'datos-generales', 'x', undefined);
    expect(aclaracionModel.create.mock.calls[0][0]).toMatchObject({
      aclaracionableId: 50,
      aclaracionableType: 'App\\Declaracion',
    });
  });

  it('empleo sin registro no se puede aclarar', async () => {
    conRegistros({});
    await expect(
      servicio.guardar(declaracion(), 'empleo', 'x', undefined),
    ).rejects.toThrow(MENSAJE_SECCION_SIN_DATOS);
  });

  it('la fiscal guarda el PDF en documento_sats_aclaracion', async () => {
    conRegistros({ documento_sats: [33] });
    aclaracionModel.create.mockResolvedValue({ id: 903 });
    documentoModel.findOne.mockResolvedValue(null);
    const r = await servicio.guardar(
      declaracion(),
      'declaracion-fiscal',
      '',
      pdf,
    );
    expect(archivos.guardar.mock.calls[0][0]).toBe('documentosat');
    expect(documentoModel.create).toHaveBeenCalledWith({
      aclaracionId: 903,
      ruta: 'documentosat/acl.pdf',
    });
    expect(r.tieneArchivo).toBe(true);
  });

  it('solo la fiscal admite archivo', async () => {
    conRegistros({ vehiculos: [1] });
    await expect(
      servicio.guardar(declaracion(), 'vehiculos', 'x', pdf),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza secciones que no aplican a la declaración', async () => {
    await expect(
      servicio.guardar(
        declaracion({ nivelCargo: '10' }),
        'vehiculos',
        'x',
        undefined,
      ),
    ).rejects.toThrow(MENSAJE_SECCION_NO_APLICA);
  });

  it('fuera de periodo o ya enviada: 409 sin escribir', async () => {
    periodoModel.findOne.mockResolvedValue(null);
    await expect(
      servicio.guardar(declaracion(), 'datos-generales', 'x', undefined),
    ).rejects.toThrow(MENSAJE_FUERA_DE_PERIODO);
    await expect(
      servicio.enviar(declaracion({ fechaEnvioAclaracion: '2026-06-02' })),
    ).rejects.toThrow(MENSAJE_ACLARACION_ENVIADA);
    expect(aclaracionModel.create).not.toHaveBeenCalled();
  });

  it('enviar pone la fecha de envío de la aclaración', async () => {
    const actualizar = jest.fn();
    const d = declaracion({ update: actualizar });
    const r = await servicio.enviar(d);
    expect(actualizar).toHaveBeenCalledWith({
      fechaEnvioAclaracion: r.fechaEnvioAclaracion,
    });
    // La aclaración cambia el PDF: se vuelve a armar y guardar en segundo plano.
    expect(pdfDeclaracion.precalentarCache).toHaveBeenCalledWith(9, 50);
    await expect(
      servicio.enviar(
        declaracion({ estatusDeclaracionId: 1, fechaEnvio: null }),
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('fechaHora usa la hora de México en formato de la tabla vieja', () => {
    expect(fechaHora(new Date('2026-06-02T18:05:09Z'))).toBe(
      '2026-06-02 12:05:09',
    );
  });
});
