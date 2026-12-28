import { BadRequestException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import {
  FueServidorPublicoManejador,
  MENSAJE_TOTAL_EXCEDIDO,
} from './fue-servidor-publico.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const anioAnterior = new Date().getFullYear() - 1;
const si = {
  fueServidorPublico: 1,
  fechaInicio: `${anioAnterior}-02-01`,
  fechaConclusion: `${anioAnterior}-11-30`,
  remuneracionNeta: 1000.4,
  ingresoPorActividadIce: 100,
  nombreRazonSocial: 'mi negocio',
  tipoDeNegocio: 'venta',
  ingresoPorActividadFinanciera: 200,
  tipoDeInstrumentoId: 7,
  especifiqueInstrumento: 'monedas',
  ingresoPorServiciosProfesionales: 300,
  tipoDeServicio: 'clases',
  ingresoPorEnajenacionBienes: 400,
  tipoDeBienId: 2,
  ingresoOtrosNoConsiderados: 500,
  tipoDeIngresoNoConsiderado: 'renta',
  ingresoNetoPareja: 50,
  observaciones: 'ok',
};

describe('FueServidorPublicoManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const instrumento = { findAll: jest.fn(), count: jest.fn() };
  const bien = { findAll: jest.fn(), count: jest.fn() };
  let manejador: FueServidorPublicoManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new FueServidorPublicoManejador(
      modelo as never,
      instrumento as never,
      bien as never,
    );
    instrumento.count.mockResolvedValue(1);
    bien.count.mockResolvedValue(1);
  });

  it('Sí: recalcula otros, neto y total en el servidor (ignora lo que mande el cliente)', async () => {
    modelo.findOne.mockResolvedValue(null);
    await manejador.guardar(declaracion, si);
    const creado = argumentoLlamada<Record<string, unknown>>(modelo.create);
    expect(creado).toMatchObject({
      declaracionId: 9,
      tipoOperacionId: TIPO_OPERACION.AGREGAR,
      fueServidorPublico: true,
      remuneracionNeta: 1000,
      otrosIngresosTotal: 1500,
      ingresoNeto: 2500,
      totalIngresosDeclarantePareja: 2550,
      nombreRazonSocial: 'MI NEGOCIO',
      tipoDeBienId: '2',
    });
    await expect(
      manejador.guardar(declaracion, { ...si, ingresoNeto: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza montos y totales que no caben en la columna entera', async () => {
    modelo.findOne.mockResolvedValue(null);
    const maximo = 2_147_483_647;
    await expect(
      manejador.guardar(declaracion, { ...si, remuneracionNeta: maximo + 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.guardar(declaracion, { ...si, remuneracionNeta: maximo }),
    ).rejects.toThrow(MENSAJE_TOTAL_EXCEDIDO);
    expect(modelo.create).not.toHaveBeenCalled();
    await manejador.guardar(declaracion, {
      ...si,
      remuneracionNeta: maximo - 1550,
    });
    expect(modelo.create).toHaveBeenCalledTimes(1);
  });

  it('Sí: un monto en 0 no pide ni guarda sus datos de apoyo', async () => {
    modelo.findOne.mockResolvedValue(null);
    await manejador.guardar(declaracion, {
      ...si,
      ingresoPorActividadIce: 0,
      nombreRazonSocial: null,
      tipoDeNegocio: null,
      ingresoPorServiciosProfesionales: '0',
      tipoDeServicio: 'se ignora',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        ingresoPorActividadIce: 0,
        nombreRazonSocial: null,
        tipoDeNegocio: null,
        tipoDeServicio: null,
      }),
    );
  });

  it('No: borra todo el detalle y los totales', async () => {
    modelo.findOne.mockResolvedValue(null);
    await manejador.guardar(declaracion, { fueServidorPublico: 0, ...{} });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        fueServidorPublico: false,
        remuneracionNeta: null,
        otrosIngresosTotal: null,
        ingresoNeto: null,
        observaciones: null,
      }),
    );
  });

  it('Sí exige fechas, remuneración y los datos de cada monto', async () => {
    await expect(
      manejador.guardar(declaracion, { ...si, fechaInicio: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.guardar(declaracion, { ...si, remuneracionNeta: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.guardar(declaracion, { ...si, tipoDeServicio: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.guardar(declaracion, { ...si, especifiqueInstrumento: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('400 con montos negativos, fechas fuera de rango o conclusión anterior al inicio', async () => {
    await expect(
      manejador.guardar(declaracion, { ...si, remuneracionNeta: -1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.guardar(declaracion, {
        ...si,
        fechaInicio: `${anioAnterior + 1}-01-01`,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.guardar(declaracion, {
        ...si,
        fechaInicio: `${anioAnterior}-12-01`,
        fechaConclusion: `${anioAnterior}-01-01`,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('actualizar una fila enviada la pasa a MODIFICAR', async () => {
    const f = {
      id: 3,
      enviado: true,
      tipoOperacionId: TIPO_OPERACION.AGREGAR,
      update: jest.fn(),
    };
    modelo.findOne.mockResolvedValue(f);
    await manejador.guardar(declaracion, si);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
    const where = argumentoLlamada(modelo.findOne, 0).where;
    expect(where).toMatchObject({ declaracionId: 9 });
    expect(where[Op.or]).toBeDefined();
  });

  it('registro devuelve 1/0 y números', async () => {
    modelo.findAll.mockResolvedValue([
      {
        id: 1,
        enviado: false,
        tipoOperacionId: 1,
        fueServidorPublico: true,
        remuneracionNeta: 10,
        tipoDeBienId: '2',
      },
    ]);
    instrumento.findAll.mockResolvedValue([]);
    bien.findAll.mockResolvedValue([]);
    const datos = await manejador.obtener(declaracion);
    expect(datos.registros[0]).toMatchObject({
      fueServidorPublico: 1,
      remuneracionNeta: 10,
      tipoDeBienId: 2,
    });
  });

  it('tieneDatos usa la declaración', async () => {
    modelo.count.mockResolvedValue(1);
    expect(await manejador.tieneDatos(declaracion)).toBe(true);
    expect(argumentoLlamada(modelo.count, 0).where).toMatchObject({
      declaracionId: 9,
    });
  });
});
