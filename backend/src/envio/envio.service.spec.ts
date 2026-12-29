import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getConnectionToken, getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import { DeclaracionAccesoService } from '../declaracion/declaracion-acceso.service';
import { TurnosDeclaracionService } from '../declaracion/turnos-declaracion.service';
import { DeclaracionPdfService } from '../declaraciones-pdf/declaracion-pdf.service';
import {
  MENSAJE_ENVIO_EXITOSO,
  mensajeAntesDeFechaLimite,
  EnvioService,
} from './envio.service';
import { TABLAS_ENVIO } from './envio.tablas';

type Fila = Record<string, unknown>;
interface OpcionesConsulta {
  replacements?: Record<string, unknown>;
  transaction?: unknown;
}

describe('EnvioService', () => {
  let service: EnvioService;
  let turnos: TurnosDeclaracionService;
  // Fecha límite que devuelve el ConfigService simulado ('modificacion.fechaLimite').
  let fechaLimite: string | null;
  const config = {
    get: jest.fn((clave: string) =>
      clave === 'modificacion.fechaLimite' ? fechaLimite : undefined,
    ),
  };

  const acceso = { obtenerPropia: jest.fn(), obtenerEditable: jest.fn() };
  const pdfDeclaracion = {
    precalentarCache: jest.fn<Promise<void>, [number, number]>(),
  };
  const servidorModel = { findByPk: jest.fn() };
  const transaccion = { commit: jest.fn(), rollback: jest.fn() };
  const conexion = {
    query: jest.fn<Promise<unknown>, [string, OpcionesConsulta?]>(),
    transaction: jest.fn(),
  };

  // Respuestas de las consultas SELECT según la tabla consultada.
  let general: Fila[];
  let parejas: Fila[];
  let domicilio: Fila[];
  let empleo: Fila[];
  let ingresos: Fila[];
  let fiscal: Fila[];
  let afectadasCandado: number;

  const declaracion = (extra: Record<string, unknown> = {}) => ({
    id: 10,
    servidorPublicoId: 4,
    tipoMovimientoId: 1,
    nivelCargo: '30',
    estatusDeclaracionId: 1,
    fechaEnvio: null,
    horaEnvio: null,
    ...extra,
  });

  const sqls = () => conexion.query.mock.calls.map((c) => c[0]);
  const updates = () => sqls().filter((s) => s.trim().startsWith('UPDATE'));

  beforeEach(async () => {
    jest.clearAllMocks();
    pdfDeclaracion.precalentarCache.mockResolvedValue(undefined);
    fechaLimite = null;
    general = [{ situacion_personal_id: 1 }];
    parejas = [{ id: 1 }];
    domicilio = [{ id: 1 }];
    empleo = [{ respuesta_id: 1 }];
    ingresos = [{ id: 1 }];
    fiscal = [{ requiere_cargar_evidencia: 0, ruta: null }];
    afectadasCandado = 1;

    conexion.transaction.mockResolvedValue(transaccion);
    conexion.query.mockImplementation((sql: string) => {
      if (sql.includes('FROM declaraciones')) return Promise.resolve(general);
      if (sql.includes('FROM datos_parejas')) return Promise.resolve(parejas);
      if (sql.includes('FROM domicilios')) return Promise.resolve(domicilio);
      if (sql.includes('FROM dato_empleo_declarantes')) {
        return Promise.resolve(empleo);
      }
      if (sql.includes('FROM ingresos_netos')) return Promise.resolve(ingresos);
      if (sql.includes('FROM documento_sats')) return Promise.resolve(fiscal);
      if (sql.includes('UPDATE declaraciones')) {
        return Promise.resolve(afectadasCandado);
      }
      return Promise.resolve(1);
    });
    servidorModel.findByPk.mockResolvedValue({ id: 4, nivelCargo: '30' });
    acceso.obtenerPropia.mockResolvedValue(declaracion());
    acceso.obtenerEditable.mockResolvedValue(declaracion());

    const modulo = await Test.createTestingModule({
      providers: [
        EnvioService,
        TurnosDeclaracionService,
        { provide: getConnectionToken('declaranet'), useValue: conexion },
        { provide: getModelToken(ServidorPublico), useValue: servidorModel },
        { provide: DeclaracionAccesoService, useValue: acceso },
        { provide: ConfigService, useValue: config },
        { provide: DeclaracionPdfService, useValue: pdfDeclaracion },
      ],
    }).compile();
    modulo.useLogger(false);
    service = modulo.get(EnvioService);
    turnos = modulo.get(TurnosDeclaracionService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('espera a que termine un guardado en curso antes de revisar la declaración', async () => {
    let terminar = () => {};
    const guardado = turnos.enTurno(
      10,
      () => new Promise<void>((listo) => (terminar = listo)),
    );
    const envio = service.enviar(10, 4);
    await new Promise(setImmediate);
    expect(acceso.obtenerEditable).not.toHaveBeenCalled();

    terminar();
    await guardado;
    await expect(envio).resolves.toMatchObject({
      mensaje: MENSAJE_ENVIO_EXITOSO,
    });
  });

  describe('estado', () => {
    it('revisa el acuse fiscal más reciente', async () => {
      await service.estado(1, 4);
      const sql = conexion.query.mock.calls
        .map((c) => String(c[0]))
        .find((c) => c.includes('FROM documento_sats'));
      expect(sql).toContain('ORDER BY id DESC LIMIT 1');
    });

    it('propaga el 404 de una declaración ajena', async () => {
      acceso.obtenerPropia.mockRejectedValue(new NotFoundException());
      await expect(service.estado(10, 99)).rejects.toThrow(NotFoundException);
      expect(conexion.query).not.toHaveBeenCalled();
    });

    it('si ya fue enviada devuelve fecha y hora sin faltantes', async () => {
      acceso.obtenerPropia.mockResolvedValue(
        declaracion({
          estatusDeclaracionId: 3,
          fechaEnvio: '2026-05-02',
          horaEnvio: '10:20:30',
        }),
      );
      await expect(service.estado(10, 1)).resolves.toEqual({
        enviada: true,
        fechaEnvio: '2026-05-02',
        horaEnvio: '10:20:30',
        disponibleDesde: null,
        faltantes: [],
      });
      expect(conexion.query).not.toHaveBeenCalled();
    });

    it('si no fue enviada lista los faltantes', async () => {
      general = [{ situacion_personal_id: null }];
      const estado = await service.estado(10, 1);
      expect(estado.enviada).toBe(false);
      expect(estado.faltantes).toEqual([
        { clave: 'datos-generales', nombre: 'Datos generales' },
      ]);
    });
  });

  describe('faltantes', () => {
    it('sin faltantes cuando todo está registrado', async () => {
      await expect(service.faltantes(declaracion() as never)).resolves.toEqual(
        [],
      );
    });

    it('datos generales faltan si situacion_personal_id es nulo', async () => {
      general = [{ situacion_personal_id: null }];
      const r = await service.faltantes(declaracion() as never);
      expect(r.map((f) => f.clave)).toEqual(['datos-generales']);
    });

    it('pareja se exige en versión completa con estado civil 2, 5 o 6', async () => {
      parejas = [];
      for (const situacion of [2, 5, 6]) {
        general = [{ situacion_personal_id: situacion }];
        const r = await service.faltantes(declaracion() as never);
        expect(r.map((f) => f.clave)).toEqual(['pareja']);
      }
    });

    it('pareja no se exige con otro estado civil ni en versión reducida', async () => {
      parejas = [];
      general = [{ situacion_personal_id: 1 }];
      expect(await service.faltantes(declaracion() as never)).toEqual([]);

      general = [{ situacion_personal_id: 2 }];
      expect(
        await service.faltantes(declaracion({ nivelCargo: '10' }) as never),
      ).toEqual([]);
    });

    it('usa el nivel del servidor si la declaración no lo trae', async () => {
      parejas = [];
      general = [{ situacion_personal_id: 2 }];
      const r = await service.faltantes(
        declaracion({ nivelCargo: null }) as never,
      );
      expect(servidorModel.findByPk).toHaveBeenCalledWith(4, expect.anything());
      expect(r.map((f) => f.clave)).toEqual(['pareja']);
    });

    it('una fila de pareja vacía no cuenta (la consulta exige nombre y primer apellido)', async () => {
      parejas = [];
      general = [{ situacion_personal_id: 2 }];
      await service.faltantes(declaracion() as never);
      const sql = sqls().find((s) => s.includes('FROM datos_parejas')) ?? '';
      expect(sql).toContain("TRIM(COALESCE(nombre, '')) <> ''");
      expect(sql).toContain("TRIM(COALESCE(primer_apellido, '')) <> ''");
      expect(sql).toContain('deleted_at IS NULL');
    });

    it('domicilio, empleo e ingresos faltan sin fila vigente, en orden de catálogo', async () => {
      domicilio = [];
      empleo = [];
      ingresos = [];
      const r = await service.faltantes(declaracion() as never);
      expect(r.map((f) => f.clave)).toEqual([
        'domicilio',
        'empleo',
        'ingresos',
      ]);
    });

    it('empleo sin respuesta falta solo en modificación y sin duplicar la clave', async () => {
      empleo = [{ respuesta_id: null }];
      expect(await service.faltantes(declaracion() as never)).toEqual([]);

      const r = await service.faltantes(
        declaracion({ tipoMovimientoId: 3 }) as never,
      );
      expect(r.map((f) => f.clave)).toEqual(['empleo']);

      empleo = [];
      const sinFila = await service.faltantes(
        declaracion({ tipoMovimientoId: 3 }) as never,
      );
      expect(sinFila.map((f) => f.clave)).toEqual(['empleo']);
    });

    it('declaración fiscal falta sin fila o sin archivo cuando requiere evidencia', async () => {
      fiscal = [];
      expect(
        (await service.faltantes(declaracion() as never)).map((f) => f.clave),
      ).toEqual(['declaracion-fiscal']);

      fiscal = [{ requiere_cargar_evidencia: 1, ruta: '' }];
      expect(
        (await service.faltantes(declaracion() as never)).map((f) => f.clave),
      ).toEqual(['declaracion-fiscal']);

      fiscal = [{ requiere_cargar_evidencia: 1, ruta: null }];
      expect(
        (await service.faltantes(declaracion() as never)).map((f) => f.clave),
      ).toEqual(['declaracion-fiscal']);

      fiscal = [{ requiere_cargar_evidencia: 1, ruta: 'a/b.pdf' }];
      expect(await service.faltantes(declaracion() as never)).toEqual([]);
    });

    it('intereses no tiene validaciones ni consultas', async () => {
      general = [{ situacion_personal_id: null }];
      domicilio = [];
      const r = await service.faltantes(
        declaracion({ tipoMovimientoId: 5 }) as never,
      );
      expect(r).toEqual([]);
      expect(conexion.query).not.toHaveBeenCalled();
    });
  });

  describe('enviar', () => {
    it('propaga el 404 de una declaración ajena', async () => {
      acceso.obtenerEditable.mockRejectedValue(new NotFoundException());
      await expect(service.enviar(10, 99)).rejects.toThrow(NotFoundException);
      expect(conexion.transaction).not.toHaveBeenCalled();
    });

    it('propaga el 409 si ya fue enviada', async () => {
      acceso.obtenerEditable.mockRejectedValue(
        new ConflictException('La declaración ya fue enviada'),
      );
      await expect(service.enviar(10, 1)).rejects.toThrow(ConflictException);
      expect(conexion.transaction).not.toHaveBeenCalled();
    });

    it('422 con los faltantes y sin tocar nada', async () => {
      general = [{ situacion_personal_id: null }];
      domicilio = [];
      const error = await service.enviar(10, 1).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(UnprocessableEntityException);
      expect(
        (error as UnprocessableEntityException).getResponse(),
      ).toMatchObject({
        message: 'Faltan secciones por registrar',
        faltantes: [
          { clave: 'datos-generales', nombre: 'Datos generales' },
          { clave: 'domicilio', nombre: 'Domicilio del declarante' },
        ],
      });
      expect(conexion.transaction).not.toHaveBeenCalled();
      expect(updates()).toHaveLength(0);
    });

    it('envía, marca todas las tablas y confirma la transacción', async () => {
      const r = await service.enviar(10, 1);
      expect(r.mensaje).toBe(MENSAJE_ENVIO_EXITOSO);
      expect(r.fechaEnvio).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(r.horaEnvio).toMatch(/^\d{2}:\d{2}:\d{2}$/);
      expect(transaccion.commit).toHaveBeenCalledTimes(1);
      expect(transaccion.rollback).not.toHaveBeenCalled();
      // candado + 2 UPDATE por cada tabla (incluida la experiencia de la pareja).
      expect(updates()).toHaveLength(1 + TABLAS_ENVIO.length * 2);
      expect(
        updates().some((s) => s.includes('experienciable_type = :tipoLiga')),
      ).toBe(true);
      const candado =
        conexion.query.mock.calls[
          conexion.query.mock.calls.findIndex((c) =>
            c[0].includes('UPDATE declaraciones'),
          )
        ];
      expect(candado[0]).toContain('fecha_envio IS NULL');
      expect(candado[1]?.replacements).toMatchObject({
        id: 10,
        enviada: 3,
        fecha: r.fechaEnvio,
        hora: r.horaEnvio,
      });
      expect(candado[1]?.transaction).toBe(transaccion);
    });

    it('tras enviar deja el PDF armándose en caché (sin esperar) y no falla si eso falla', async () => {
      pdfDeclaracion.precalentarCache.mockRejectedValue(new Error('pdf'));
      const r = await service.enviar(10, 1);
      expect(r.mensaje).toBe(MENSAJE_ENVIO_EXITOSO);
      expect(pdfDeclaracion.precalentarCache).toHaveBeenCalledWith(4, 10);
      expect(pdfDeclaracion.precalentarCache).toHaveBeenCalledTimes(1);
    });

    it('no arma el PDF si el envío no se concreta', async () => {
      afectadasCandado = 0;
      await expect(service.enviar(10, 1)).rejects.toThrow(ConflictException);
      general = [{ situacion_personal_id: null }];
      domicilio = [];
      await expect(service.enviar(10, 1)).rejects.toThrow(
        UnprocessableEntityException,
      );
      expect(pdfDeclaracion.precalentarCache).not.toHaveBeenCalled();
    });

    it('0 filas afectadas por el candado: 409 y rollback sin marcar tablas', async () => {
      afectadasCandado = 0;
      await expect(service.enviar(10, 1)).rejects.toThrow(ConflictException);
      expect(transaccion.rollback).toHaveBeenCalledTimes(1);
      expect(transaccion.commit).not.toHaveBeenCalled();
      expect(updates()).toHaveLength(1);
    });

    it('un error al marcar hace rollback y se propaga', async () => {
      conexion.query.mockImplementation((sql: string) => {
        if (sql.includes('FROM declaraciones')) return Promise.resolve(general);
        if (sql.includes('FROM datos_parejas')) return Promise.resolve(parejas);
        if (sql.includes('FROM domicilios')) return Promise.resolve(domicilio);
        if (sql.includes('FROM dato_empleo_declarantes')) {
          return Promise.resolve(empleo);
        }
        if (sql.includes('FROM ingresos_netos'))
          return Promise.resolve(ingresos);
        if (sql.includes('FROM documento_sats')) return Promise.resolve(fiscal);
        if (sql.includes('UPDATE declaraciones')) return Promise.resolve(1);
        return Promise.reject(new Error('fallo de BD'));
      });
      await expect(service.enviar(10, 1)).rejects.toThrow('fallo de BD');
      expect(transaccion.rollback).toHaveBeenCalledTimes(1);
      expect(transaccion.commit).not.toHaveBeenCalled();
      // MyISAM no deshace: la declaración se regresa a mano a como estaba.
      const reversa = conexion.query.mock.calls.find((c) =>
        c[0].includes('fecha_envio = NULL'),
      );
      expect(reversa?.[0]).toContain('UPDATE declaraciones');
      expect(reversa?.[1]?.replacements).toMatchObject({ id: 10, anterior: 1 });
    });

    it('intereses (tipo 5) no valida y solo marca tablas de intereses', async () => {
      acceso.obtenerEditable.mockResolvedValue(
        declaracion({ tipoMovimientoId: 5 }),
      );
      await service.enviar(10, 1);
      const intereses = TABLAS_ENVIO.filter((t) => t.grupo === 'intereses');
      expect(updates()).toHaveLength(1 + intereses.length * 2);
      const marcadas = updates().slice(1).join('\n');
      for (const t of TABLAS_ENVIO) {
        const incluida = marcadas.includes(`UPDATE ${t.tabla} `);
        expect(incluida).toBe(t.grupo === 'intereses');
      }
      expect(sqls().some((s) => s.startsWith('SELECT'))).toBe(false);
    });

    it('marca en dos pasadas: primero sin cambios en todas las tablas y luego enviado', async () => {
      await service.enviar(10, 1);
      const marcados = conexion.query.mock.calls.slice(
        conexion.query.mock.calls.findIndex((c) =>
          c[0].includes('UPDATE declaraciones'),
        ) + 1,
      );
      const n = TABLAS_ENVIO.length;
      const sinCambios = marcados.slice(0, n);
      const enviados = marcados.slice(n, 2 * n);
      for (const [sql, opciones] of sinCambios) {
        expect(sql).toMatch(/SET tipo_operacion(es)?_id = :sinCambios/);
        expect(sql).toMatch(
          /enviado = 1 AND tipo_operacion(es)?_id = :agregar/,
        );
        expect(opciones?.replacements).toMatchObject({
          sinCambios: 3,
          agregar: 1,
        });
      }
      for (const [sql] of enviados) {
        expect(sql).toContain('SET enviado = 1');
        expect(sql).not.toContain('tipo_operacion');
      }
      // Tablas con borrado lógico solo marcan filas vigentes.
      expect(sinCambios[0][0]).toContain('deleted_at IS NULL'); // datos_curriculares
    });

    it('usa tipo_operaciones_id en vehículos, empresas y representación', async () => {
      await service.enviar(10, 1);
      const sinCambios = updates().filter((s) => s.includes(':sinCambios'));
      for (const tabla of [
        'vehiculos',
        'participacion_empresas',
        'representaciones',
      ]) {
        const sql = sinCambios.find((s) => s.includes(`UPDATE ${tabla} `));
        expect(sql).toContain('SET tipo_operaciones_id = :sinCambios');
      }
      const otra = sinCambios.find((s) =>
        s.includes('UPDATE adeudos_pasivos '),
      );
      expect(otra).toContain('SET tipo_operacion_id = :sinCambios');
    });

    it('bloquea la modificación antes de la fecha límite (422) sin tocar la BD', async () => {
      acceso.obtenerEditable.mockResolvedValue(
        declaracion({ tipoMovimientoId: 3 }),
      );
      fechaLimite = '2999-05-01';
      const error = await service.enviar(10, 1).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(UnprocessableEntityException);
      expect(
        (error as UnprocessableEntityException).getResponse(),
      ).toMatchObject({
        message: mensajeAntesDeFechaLimite('2999-05-01'),
        faltantes: [],
        disponibleDesde: '2999-05-01',
      });
      // La fecha va en texto, como el viejo.
      expect(
        (error as UnprocessableEntityException).getResponse(),
      ).toMatchObject({
        message:
          'Podrá enviar su declaración de modificación a partir del 1 de mayo de 2999',
      });
      expect(config.get).toHaveBeenCalledWith('modificacion.fechaLimite');
      expect(updates()).toHaveLength(0);
    });

    it('permite la modificación si la fecha límite ya pasó o está vacía; otros tipos la ignoran', async () => {
      acceso.obtenerEditable.mockResolvedValue(
        declaracion({ tipoMovimientoId: 3 }),
      );
      fechaLimite = '2000-01-01';
      await expect(service.enviar(10, 1)).resolves.toMatchObject({
        mensaje: MENSAJE_ENVIO_EXITOSO,
      });

      fechaLimite = null;
      await expect(service.enviar(10, 1)).resolves.toBeDefined();

      acceso.obtenerEditable.mockResolvedValue(declaracion());
      fechaLimite = '2999-05-01';
      await expect(service.enviar(10, 1)).resolves.toBeDefined();
    });

    it('estado informa desde cuándo se podrá enviar la modificación', async () => {
      acceso.obtenerPropia.mockResolvedValue(
        declaracion({ tipoMovimientoId: 3 }),
      );
      fechaLimite = '2999-05-01';
      expect((await service.estado(10, 1)).disponibleDesde).toBe('2999-05-01');
    });
  });
});
