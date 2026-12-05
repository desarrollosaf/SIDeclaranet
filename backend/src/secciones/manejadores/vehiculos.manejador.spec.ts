import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { VehiculosManejador } from './vehiculos.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const body = {
  tipoVehiculoId: 1,
  titularId: 1,
  tipoTransmisorId: 1,
  nombreTransmisorF: 'carlos pérez',
  relacionId: 3,
  marca: 'renault',
  modelo: 'clío',
  ano: 2006,
  numSerie: '1hgcm82633a004352',
  lugarRegistroId: 1,
  entidadId: 15,
  formaAdquisicionId: 1,
  formaPagoId: 2,
  valor: 50000,
  monedaId: 101,
  fecha: '2020-01-02',
};

const catalogo = () => ({
  count: jest.fn().mockResolvedValue(1),
  findAll: jest.fn().mockResolvedValue([]),
});

describe('VehiculosManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const motivo = catalogo();
  const cats = Array.from({ length: 10 }, catalogo);
  let manejador: VehiculosManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    for (const c of [motivo, ...cats]) {
      c.count.mockResolvedValue(1);
      c.findAll.mockResolvedValue([]);
    }
    manejador = new VehiculosManejador(
      modelo as never,
      motivo as never,
      ...(cats as [
        never,
        never,
        never,
        never,
        never,
        never,
        never,
        never,
        never,
        never,
      ]),
    );
  });

  const fila = (extra = {}) => ({
    id: 4,
    enviado: false,
    tipoOperacionId: TIPO_OPERACION.AGREGAR,
    update: jest.fn(),
    destroy: jest.fn(),
    ...extra,
  });

  it('crea polimórfico con tipo AGREGAR y textos en mayúsculas', async () => {
    await manejador.crear(declaracion, body);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        vehiculosableId: 9,
        vehiculosableType: 'App\\Declaracion',
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        vMarca: 'RENAULT',
        vNumSerie: '1HGCM82633A004352',
        vNombreFisica: 'CARLOS PÉREZ',
        entidadesId: 15,
        paisId: null,
      }),
    );
  });

  it('registrado en el extranjero exige país y limpia la entidad', async () => {
    await expect(
      manejador.crear(declaracion, { ...body, lugarRegistroId: 2 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      ...body,
      lugarRegistroId: 2,
      paisId: 5,
      entidadId: null,
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({ paisId: 5, entidadesId: null }),
    );
  });

  it('transmisor persona moral: razón social y RFC de 12; limpia los de física', async () => {
    await manejador.crear(declaracion, {
      ...body,
      tipoTransmisorId: 2,
      nombreTransmisorF: 'carlos',
      nombreTransmisorM: 'autos sa',
      rfcTransmisorM: 'aut010101ab1',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        vNombreFisica: null,
        vNombreMoral: 'AUTOS SA',
        vRfcMoral: 'AUT010101AB1',
      }),
    );
    await expect(
      manejador.crear(declaracion, {
        ...body,
        tipoTransmisorId: 2,
        nombreTransmisorM: 'autos sa',
        rfcTransmisorM: 'corto',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('forma de adquisición sin pago limpia pago, valor y moneda', async () => {
    await manejador.crear(declaracion, {
      ...body,
      formaAdquisicionId: 4,
      formaPagoId: 2,
      valor: 100,
      monedaId: 101,
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        pagoId: null,
        vValor: null,
        tipoMonedasId: null,
      }),
    );
  });

  it('400 con año inválido, valor negativo o fecha futura', async () => {
    for (const malo of [
      { ...body, ano: 99 },
      { ...body, valor: -5 },
      { ...body, fecha: '2999-01-01' },
      { ...body, titularId: 6 },
    ]) {
      await expect(manejador.crear(declaracion, malo)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    }
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('400 si un catálogo no existe', async () => {
    cats[0].count.mockResolvedValue(0);
    await expect(manejador.crear(declaracion, body)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('editar un registro enviado lo pasa a MODIFICAR', async () => {
    const f = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    await manejador.actualizar(declaracion, 4, body);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
  });

  it('baja enviada: tipo BAJA con motivo; no enviada: borrado lógico', async () => {
    const enviada = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(enviada);
    await manejador.baja(declaracion, 4, {
      motivoBajaId: 4,
      motivoBaja: 'vendido',
    });
    expect(enviada.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajasId: 4,
      motivoBaja: 'VENDIDO',
    });
    const nueva = fila();
    modelo.findOne.mockResolvedValue(nueva);
    await manejador.baja(declaracion, 4);
    expect(nueva.destroy).toHaveBeenCalled();
  });

  it('busca el registro filtrando por la declaración (sin IDOR)', async () => {
    modelo.findOne.mockResolvedValue(null);
    await expect(manejador.baja(declaracion, 77)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    const where = argumentoLlamada(modelo.findOne, 0).where;
    expect(where).toMatchObject({
      id: 77,
      vehiculosableId: 9,
      vehiculosableType: 'App\\Declaracion',
    });
    expect(where[Op.or]).toBeDefined();
  });
});
