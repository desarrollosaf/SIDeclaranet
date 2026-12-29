import { BadRequestException, ConflictException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { ArchivoSubido } from '../common/archivo-subido';
import type { Aclaracion } from '../database/models/aclaracion.model';
import type { Declaracion } from '../database/models/declaracion.model';
import type { DocumentoSatAclaracion } from '../database/models/documento-sat-aclaracion.model';
import type { PeriodoAclaracion } from '../database/models/periodo-aclaracion.model';
import { TurnosDeclaracionService } from '../declaracion/turnos-declaracion.service';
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
import { DESTINOS_ACLARACION } from './destinos-aclaracion';

const pdf: ArchivoSubido = {
  buffer: Buffer.from('%PDF-1.7 aclaracion\n%%EOF', 'latin1'),
  originalname: 'a.pdf',
  mimetype: 'application/pdf',
  size: 20,
};

describe('AclaracionesService', () => {
  type Fila = Record<string, unknown>;
  interface Guardada {
    id: number;
    tipo: string;
    aclaracionableId: number;
    observaciones: string;
    fecha: string;
  }
  // Base falsa de aclaraciones: filas, dueños anotados, registros y declaraciones.
  let filas: Guardada[];
  let origen: Map<number, number>;
  let registros: Record<string, { id: number; dueno: number }[]>;
  let fechas: Record<number, [string | null, string | null]>;
  const aclaracionModel = {
    create: jest.fn<Promise<Fila>, [Fila]>(),
    update: jest.fn<Promise<void>, [Fila, { where: { id: number } }]>(),
    destroy: jest.fn<
      Promise<void>,
      [{ where: { id: number }; force: boolean }]
    >(),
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
      reload: jest.fn(),
      ...extra,
    }) as unknown as Declaracion;

  const destinos = Object.values(DESTINOS_ACLARACION);
  const fechasDe = (id: number) => ({
    id,
    fecha_envio: fechas[id]?.[0] ?? null,
    fecha_envio_aclaracion: fechas[id]?.[1] ?? null,
  });

  const consultar = (sql: string, opciones: { replacements: Fila }) => {
    const r = opciones.replacements;
    const tabla = /(?:FROM|UPDATE) `?(\w+)`?/.exec(sql)?.[1] ?? '';
    if (sql.startsWith('INSERT INTO aclaraciones_origen')) {
      origen.set(r['aclaracionId'] as number, r['declaracionId'] as number);
      return Promise.resolve([]);
    }
    if (sql.includes('FROM aclaraciones a')) {
      const tipos = Object.entries(r).filter(([k]) => /^t\d+$/.test(k));
      const encontradas = filas.flatMap((f) => {
        const destino = destinos.find((d) => d.tipo === f.tipo);
        if (!destino || !tipos.some(([, t]) => t === f.tipo)) return [];
        const deRegistro = destino.tabla
          ? (registros[destino.tabla] ?? []).some(
              (g) =>
                g.id === f.aclaracionableId && g.dueno === r['declaracionId'],
            )
          : f.aclaracionableId === r['declaracionId'];
        const respaldo =
          destino.conRespaldo && f.aclaracionableId === r['declaracionId'];
        if (!deRegistro && !respaldo) return [];
        return [
          {
            id: f.id,
            tipo: f.tipo,
            aclaracionable_id: f.aclaracionableId,
            observaciones: f.observaciones,
            fecha_aclaracion: f.fecha,
            creada: null,
            de_registro: Number(deRegistro),
            origen: origen.get(f.id) ?? null,
          },
        ];
      });
      return Promise.resolve(encontradas);
    }
    if (sql.includes('JOIN declaraciones o')) {
      return Promise.resolve(
        (registros[tabla] ?? []).map((g) => ({
          registro_id: g.id,
          ...fechasDe(g.dueno),
        })),
      );
    }
    if (sql.includes('FROM declaraciones d')) {
      return Promise.resolve(
        (r['ids'] as number[]).filter((id) => fechas[id]).map(fechasDe),
      );
    }
    return Promise.resolve(
      (registros[tabla] ?? [])
        .filter((g) => g.dueno === r['declaracionId'])
        .map((g) => ({ id: g.id })),
    );
  };

  /** Registros de la declaración 50 por tabla. */
  const conRegistros = (porTabla: Record<string, number[]>) => {
    for (const [tabla, ids] of Object.entries(porTabla)) {
      registros[tabla] = ids.map((id) => ({ id, dueno: 50 }));
    }
  };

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
      new TurnosDeclaracionService(),
    );
    filas = [];
    origen = new Map();
    registros = {};
    fechas = { 50: ['2026-05-20', null] };
    declaranet.query.mockImplementation(consultar);
    aclaracionModel.create.mockImplementation((datos) => {
      const nueva = {
        id: 900 + filas.length,
        tipo: datos['aclaracionableType'] as string,
        aclaracionableId: datos['aclaracionableId'] as number,
        observaciones: datos['observaciones'] as string,
        fecha: datos['fechaAclaracion'] as string,
      };
      filas.push(nueva);
      return Promise.resolve(nueva);
    });
    aclaracionModel.update.mockImplementation((datos, { where }) => {
      const f = filas.find((x) => x.id === where.id);
      if (f) f.observaciones = datos['observaciones'] as string;
      return Promise.resolve();
    });
    aclaracionModel.destroy.mockImplementation(({ where }) => {
      filas = filas.filter((x) => x.id !== where.id);
      return Promise.resolve();
    });
    pdfDeclaracion.precalentarCache.mockResolvedValue(undefined);
    periodoModel.findOne.mockResolvedValue({ id: 1 });
    archivos.guardar.mockResolvedValue('documentosat/acl.pdf');
  });

  it('no guarda una aclaración que esperaba su turno mientras se enviaba', async () => {
    let enviada: string | null = null;
    const nueva = () => {
      const d = declaracion();
      d.update = jest.fn((v: Partial<Declaracion>) => {
        enviada = v.fechaEnvioAclaracion ?? null;
        return Promise.resolve(d);
      }) as never;
      d.reload = jest.fn(() => {
        d.fechaEnvioAclaracion = enviada;
        return Promise.resolve(d);
      });
      return d;
    };
    // Las dos se leyeron antes de que la primera terminara.
    const [envio, guardado] = await Promise.allSettled([
      servicio.enviar(nueva()),
      servicio.guardar(nueva(), 'datos-generales', 'tarde', undefined),
    ]);
    expect(envio.status).toBe('fulfilled');
    expect(guardado).toMatchObject({
      status: 'rejected',
      reason: { message: MENSAJE_ACLARACION_ENVIADA },
    });
    expect(filas).toHaveLength(0);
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
    const r = await servicio.listar(declaracion({ nivelCargo: '10' }));
    const claves = r.secciones.map((s) => s.clave);
    expect(claves).toContain('datos-generales');
    expect(claves).not.toContain('bienes-inmuebles');
    expect(claves).not.toContain('fue-servidor-publico');
    expect(r.estado).toBe('disponible');
  });

  it('listar de intereses (tipo 5) solo trae secciones de intereses', async () => {
    const r = await servicio.listar(declaracion({ tipoMovimientoId: 5 }));
    expect(r.secciones.map((s) => s.clave)).not.toContain('datos-generales');
    expect(r.secciones.map((s) => s.clave)).toContain('viajes');
  });

  it('guardar crea la aclaración con el id del primer registro de la sección', async () => {
    conRegistros({ vehiculos: [71, 72] });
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

  const fila = (
    id: number,
    aclaracionableId: number,
    observaciones: string,
  ): Guardada => ({
    id,
    tipo: 'App\\Vehiculo',
    aclaracionableId,
    observaciones,
    fecha: '2024-06-17 10:00:00',
  });

  it('guardar actualiza la existente del primer registro que la tenga', async () => {
    conRegistros({ vehiculos: [71, 72] });
    filas = [fila(5, 72, 'Antes')];
    await servicio.guardar(declaracion(), 'vehiculos', 'Nuevo', undefined);
    expect(filas).toEqual([
      expect.objectContaining({ id: 5, observaciones: 'Nuevo' }),
    ]);
    expect(origen.get(5)).toBe(50);
    expect(aclaracionModel.create).not.toHaveBeenCalled();
  });

  it('dos guardados a la vez no crean dos aclaraciones', async () => {
    conRegistros({ vehiculos: [71] });
    await Promise.all([
      servicio.guardar(declaracion(), 'vehiculos', 'a', undefined),
      servicio.guardar(declaracion(), 'vehiculos', 'b', undefined),
    ]);
    expect(filas).toEqual([expect.objectContaining({ observaciones: 'b' })]);
  });

  it('si no se puede anotar el dueño, borra la aclaración recién creada', async () => {
    declaranet.query.mockImplementation(
      (sql: string, o: { replacements: Fila }) =>
        sql.startsWith('INSERT')
          ? Promise.reject(new Error('sin tabla'))
          : consultar(sql, o),
    );
    await expect(
      servicio.guardar(declaracion(), 'viajes', 'x', undefined),
    ).rejects.toThrow('sin tabla');
    expect(aclaracionModel.destroy).toHaveBeenCalledWith({
      where: { id: 900 },
      force: true,
    });
    expect(filas).toEqual([]);
  });

  // El 50 es a la vez la declaración D y un vehículo de la declaración O (7).
  describe('número ambiguo', () => {
    beforeEach(() => {
      registros['vehiculos'] = [{ id: 50, dueno: 7 }];
      fechas[7] = ['2024-06-05', '2024-06-20'];
    });

    it('D aclara su sección vacía sin tocar la aclaración ajena', async () => {
      fechas[50] = ['2026-05-20', null];
      filas = [fila(5, 50, 'De O')];
      await servicio.guardar(declaracion(), 'vehiculos', 'De D', undefined);
      expect(filas).toEqual([
        expect.objectContaining({ id: 5, observaciones: 'De O' }),
        expect.objectContaining({
          aclaracionableId: 50,
          observaciones: 'De D',
        }),
      ]);
      expect(origen.get(901)).toBe(50);
      const lista = await servicio.listar(declaracion());
      expect(
        lista.secciones.find((s) => s.clave === 'vehiculos')?.observaciones,
      ).toBe('De D');
    });

    it('O no ve ni sobrescribe la de D', async () => {
      filas = [fila(5, 50, 'De D')];
      origen.set(5, 50);
      const o = declaracion({ id: 7 });
      const lista = await servicio.listar(o);
      expect(
        lista.secciones.find((s) => s.clave === 'vehiculos')?.observaciones,
      ).toBeNull();
      await servicio.guardar(o, 'vehiculos', 'De O', undefined);
      expect(filas).toEqual([
        expect.objectContaining({ id: 5, observaciones: 'De D' }),
        expect.objectContaining({
          aclaracionableId: 50,
          observaciones: 'De O',
        }),
      ]);
      expect(origen.get(901)).toBe(7);
    });
  });

  it('sin registros usa el id de la declaración si el sistema anterior lo hacía', async () => {
    await servicio.guardar(declaracion(), 'viajes', 'Ninguno', undefined);
    expect(aclaracionModel.create.mock.calls[0][0]).toMatchObject({
      aclaracionableId: 50,
      aclaracionableType: 'App\\Viajes',
    });
  });

  it('datos generales cuelga de la declaración', async () => {
    await servicio.guardar(declaracion(), 'datos-generales', 'x', undefined);
    expect(aclaracionModel.create.mock.calls[0][0]).toMatchObject({
      aclaracionableId: 50,
      aclaracionableType: 'App\\Declaracion',
    });
  });

  it('empleo sin registro no se puede aclarar', async () => {
    await expect(
      servicio.guardar(declaracion(), 'empleo', 'x', undefined),
    ).rejects.toThrow(MENSAJE_SECCION_SIN_DATOS);
  });

  it('la fiscal guarda el PDF en documento_sats_aclaracion', async () => {
    conRegistros({ documento_sats: [33] });
    documentoModel.findOne.mockResolvedValue(null);
    const r = await servicio.guardar(
      declaracion(),
      'declaracion-fiscal',
      '',
      pdf,
    );
    expect(archivos.guardar.mock.calls[0][0]).toBe('documentosat');
    expect(documentoModel.create).toHaveBeenCalledWith({
      aclaracionId: 900,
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
