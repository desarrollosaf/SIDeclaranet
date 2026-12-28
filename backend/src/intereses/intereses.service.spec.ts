import { BadRequestException, ConflictException } from '@nestjs/common';
import type { Declaracion } from '../database/models/declaracion.model';
import type { EstatusDeclaracion } from '../database/models/estatus-declaracion.model';
import type { FolioIntereses } from '../database/models/folio-intereses.model';
import type { DeclaracionAccesoService } from '../declaracion/declaracion-acceso.service';
import {
  InteresesService,
  MENSAJE_INTERESES_PENDIENTE,
  MENSAJE_SIN_DECLARACION_PREVIA,
} from './intereses.service';

describe('InteresesService', () => {
  const acceso = { servidorDeUsuario: jest.fn() };
  const declaracionModel = {
    findAll: jest.fn<
      Promise<unknown[]>,
      [{ where: Record<string, unknown> }]
    >(),
    findOne: jest.fn(),
  };
  const estatusModel = { findAll: jest.fn() };
  const folioModel = {
    findAll: jest.fn(),
    create: jest.fn<Promise<unknown>, [Record<string, unknown>]>(),
  };
  const consultas: string[] = [];
  const declaranet = {
    query: jest.fn(),
    transaction: jest.fn((fn: (t: unknown) => unknown) => fn({})),
    getQueryInterface: () => ({
      describeTable: jest.fn().mockResolvedValue({
        id: {},
        servidor_publico_id: {},
        nivel_cargo: {},
        tipo_movimiento_id: {},
        fecha_envio: {},
        fecha_envio_aclaracion: {},
        created_at: {},
      }),
    }),
  };
  let servicio: InteresesService;

  beforeEach(() => {
    jest.clearAllMocks();
    consultas.length = 0;
    servicio = new InteresesService(
      acceso as unknown as DeclaracionAccesoService,
      declaracionModel as unknown as typeof Declaracion,
      estatusModel as unknown as typeof EstatusDeclaracion,
      folioModel as unknown as typeof FolioIntereses,
      declaranet as never,
    );
    acceso.servidorDeUsuario.mockResolvedValue(9);
    declaranet.query.mockImplementation((sql: string) => {
      consultas.push(sql);
      if (sql.includes('GET_LOCK')) return Promise.resolve([{ tomado: 1 }]);
      if (sql.includes('MAX(folio)')) return Promise.resolve([{ maximo: 583 }]);
      if (sql.startsWith('INSERT')) return Promise.resolve([777, 1]);
      return Promise.resolve([]);
    });
  });

  it('iniciar copia la última declaración y asigna el siguiente folio bajo candado', async () => {
    declaracionModel.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 40 });
    expect(await servicio.iniciar(1)).toEqual({ id: 777, folio: 584 });

    const insert = consultas.find((c) => c.startsWith('INSERT'))!;
    expect(insert).toContain('`servidor_publico_id`, `nivel_cargo`');
    expect(insert).not.toContain('`fecha_envio`');
    expect(insert).not.toContain('`id`,');
    expect(folioModel.create.mock.calls[0][0]).toEqual({
      declaracionId: 777,
      folio: 584,
    });
    // Candado antes del folio y liberado al final.
    const orden = consultas.map((c) =>
      c.includes('GET_LOCK')
        ? 'lock'
        : c.includes('RELEASE_LOCK')
          ? 'unlock'
          : c.includes('MAX')
            ? 'max'
            : 'otro',
    );
    expect(orden.indexOf('lock')).toBeLessThan(orden.indexOf('max'));
    expect(orden[orden.length - 1]).toBe('unlock');
  });

  it('no inicia otra si ya hay una de intereses pendiente', async () => {
    declaracionModel.findOne.mockResolvedValueOnce({ id: 3 });
    await expect(servicio.iniciar(1)).rejects.toThrow(
      MENSAJE_INTERESES_PENDIENTE,
    );
    expect(declaranet.transaction).not.toHaveBeenCalled();
  });

  it('si aparece una pendiente mientras espera el candado: 409 sin insertar', async () => {
    declaracionModel.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 40 })
      .mockResolvedValueOnce({ id: 41 });
    await expect(servicio.iniciar(1)).rejects.toThrow(
      MENSAJE_INTERESES_PENDIENTE,
    );
    expect(consultas.some((c) => c.startsWith('INSERT'))).toBe(false);
    expect(folioModel.create).not.toHaveBeenCalled();
    expect(consultas[consultas.length - 1]).toContain('RELEASE_LOCK');
  });

  it('sin declaración previa: 400', async () => {
    declaracionModel.findOne.mockResolvedValue(null);
    await expect(servicio.iniciar(1)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(servicio.iniciar(1)).rejects.toThrow(
      MENSAJE_SIN_DECLARACION_PREVIA,
    );
  });

  it('si no obtiene el candado no crea nada', async () => {
    declaracionModel.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 40 });
    declaranet.query.mockImplementation((sql: string) =>
      Promise.resolve(sql.includes('GET_LOCK') ? [{ tomado: 0 }] : []),
    );
    await expect(servicio.iniciar(1)).rejects.toBeInstanceOf(ConflictException);
    expect(folioModel.create).not.toHaveBeenCalled();
  });

  it('listar trae el folio y el estatus de cada una', async () => {
    declaracionModel.findAll.mockResolvedValue([
      {
        id: 10,
        estatusDeclaracionId: 3,
        fechaEnvio: '2026-11-20',
        fechaDeclaracion: '2026-11-19',
      },
      {
        id: 11,
        estatusDeclaracionId: 1,
        fechaEnvio: null,
        fechaDeclaracion: '2026-12-01',
      },
    ]);
    estatusModel.findAll.mockResolvedValue([
      { id: 1, estatus: 'Iniciada' },
      { id: 3, estatus: 'Enviada' },
    ]);
    folioModel.findAll.mockResolvedValue([{ declaracionId: 10, folio: 12 }]);
    const r = await servicio.listar(1);
    expect(r[0]).toMatchObject({
      id: 10,
      folio: 12,
      estatus: 'Enviada',
      editable: false,
    });
    expect(r[1]).toMatchObject({
      id: 11,
      folio: null,
      estatus: 'Iniciada',
      editable: true,
    });
    expect(
      declaracionModel.findAll.mock.calls[0][0].where.servidorPublicoId,
    ).toBe(9);
  });
});
