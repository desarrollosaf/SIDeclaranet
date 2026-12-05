import { BadRequestException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_MOVIMIENTO, TIPO_OPERACION } from '../../declaracion/constantes';
import { IngresosManejador } from './ingresos.manejador';
import { argumentoLlamada } from './prueba-utils';

const modificacion = {
  id: 9,
  tipoMovimientoId: TIPO_MOVIMIENTO.MODIFICACION,
} as never;
const inicial = { id: 9, tipoMovimientoId: TIPO_MOVIMIENTO.INICIAL } as never;
const body = {
  ingresoMensualPublico: 1000,
  ingresoPorActividadIce: 100,
  nombreRazonSocial: 'mi negocio',
  tipoDeNegocio: 'venta',
  ingresoPorActividadFinanciera: 200,
  tipoDeInstrumento: 7,
  especifiqueInstrumento: 'monedas',
  ingresoPorServiciosProfesionales: 300,
  tipoDeServicio: 'clases',
  ingresoEnajenacion: 400,
  tipoBienEnajenadoId: 2,
  ingresoOtros: 500,
  tipoDeIngreso: 'renta',
  ingresoMensualNetoPareja: 50.5,
  aclaracionesObservaciones: 'ok',
};

describe('IngresosManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const instrumento = { findAll: jest.fn(), count: jest.fn() };
  const bien = { findAll: jest.fn(), count: jest.fn() };
  let manejador: IngresosManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new IngresosManejador(
      modelo as never,
      instrumento as never,
      bien as never,
    );
    instrumento.count.mockResolvedValue(1);
    bien.count.mockResolvedValue(1);
    modelo.findOne.mockResolvedValue(null);
  });

  it('recalcula suma, neto y total en el servidor', async () => {
    await manejador.guardar(modificacion, body);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        declaracionId: 9,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        nombreRazonSocial: 'MI NEGOCIO',
        ingresoMensualSuma: 1500,
        ingresoMensualNeto: 2500,
        totalIngresosDeclarantePareja: 2550.5,
      }),
    );
  });

  it('rechaza los totales enviados por el cliente (campos desconocidos)', async () => {
    await expect(
      manejador.guardar(modificacion, { ...body, ingresoMensualNeto: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('inicial: no hay enajenación (se limpia y no suma)', async () => {
    await manejador.guardar(inicial, body);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        ingresoEnajenacion: null,
        tipoBienEnajenadoId: null,
        ingresoMensualSuma: 1100,
        ingresoMensualNeto: 2100,
      }),
    );
  });

  it('sin monto se limpian sus datos de apoyo', async () => {
    await manejador.guardar(modificacion, {
      ingresoMensualPublico: 10,
      nombreRazonSocial: 'sobra',
      tipoDeInstrumento: 3,
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        nombreRazonSocial: null,
        tipoDeInstrumento: null,
        ingresoMensualSuma: 0,
        ingresoMensualNeto: 10,
        totalIngresosDeclarantePareja: 10,
      }),
    );
  });

  it('400 si falta el dato de apoyo de un monto', async () => {
    for (const quitar of [
      'nombreRazonSocial',
      'tipoDeNegocio',
      'tipoDeInstrumento',
      'especifiqueInstrumento',
      'tipoDeServicio',
      'tipoDeIngreso',
      'tipoBienEnajenadoId',
    ]) {
      await expect(
        manejador.guardar(modificacion, { ...body, [quitar]: null }),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('400 con montos negativos o remuneración faltante o catálogo inexistente', async () => {
    await expect(
      manejador.guardar(modificacion, { ...body, ingresoOtros: -5 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.guardar(modificacion, { ...body, ingresoMensualPublico: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
    instrumento.count.mockResolvedValue(0);
    await expect(manejador.guardar(modificacion, body)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('actualizar una fila enviada la pasa a MODIFICAR y filtra por la declaración', async () => {
    const f = {
      id: 3,
      enviado: true,
      tipoOperacionId: TIPO_OPERACION.AGREGAR,
      update: jest.fn(),
    };
    modelo.findOne.mockResolvedValue(f);
    await manejador.guardar(modificacion, body);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
    const where = argumentoLlamada(modelo.findOne, 0).where;
    expect(where).toMatchObject({ declaracionId: 9 });
    expect(where[Op.or]).toBeDefined();
  });

  it('tieneDatos: existe una fila vigente de la declaración', async () => {
    modelo.count.mockResolvedValue(1);
    expect(await manejador.tieneDatos(modificacion)).toBe(true);
    expect(argumentoLlamada(modelo.count, 0).where).toMatchObject({
      declaracionId: 9,
    });
  });
});
