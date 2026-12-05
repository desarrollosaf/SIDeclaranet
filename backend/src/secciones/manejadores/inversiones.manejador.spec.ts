import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { InversionesManejador } from './inversiones.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const body = {
  tipoInversionId: 1,
  descripcionTipoInversionId: 2,
  titularInversionId: 1,
  ubicacionInversionId: 1,
  institucionRazonSocial: ' banco del bienestar ',
  rfcTitular: 'ban010101ab1',
  numeroCuentaPoliza: '0101abc',
  tipoMonedaId: 101,
  saldoALaFecha: '1,234.50',
};

const catalogo = () => ({
  count: jest.fn().mockResolvedValue(1),
  findAll: jest.fn().mockResolvedValue([]),
});

describe('InversionesManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const motivo = catalogo();
  const saldoModel = { findOne: jest.fn(), create: jest.fn() };
  // tipo, subtipo, titular, persona, ubicación, país, moneda
  const cats = Array.from({ length: 7 }, catalogo);
  let manejador: InversionesManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    for (const c of [motivo, ...cats]) {
      c.count.mockResolvedValue(1);
      c.findAll.mockResolvedValue([]);
    }
    manejador = new InversionesManejador(
      modelo as never,
      motivo as never,
      saldoModel as never,
      ...(cats as [never, never, never, never, never, never, never]),
    );
  });

  const fila = (extra = {}) => ({
    id: 4,
    enviado: false,
    tipoOperacionId: TIPO_OPERACION.AGREGAR,
    saldoALaFecha: 1000,
    update: jest.fn(),
    destroy: jest.fn(),
    ...extra,
  });

  it('crea con tipo AGREGAR, FK de la declaración y saldo como número', async () => {
    await manejador.crear(declaracion, body);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        declaracionId: 9,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        institucionRazonSocial: 'BANCO DEL BIENESTAR',
        rfcTitular: 'BAN010101AB1',
        saldoALaFecha: 1234.5,
        paisUbicacionCuentaId: null,
      }),
    );
  });

  it('la descripción se valida contra el tipo de inversión elegido', async () => {
    await manejador.crear(declaracion, body);
    expect(cats[1].count).toHaveBeenCalledWith({
      where: { tipoInversionId: 1, id: 2 },
    });
    cats[1].count.mockResolvedValue(0);
    await expect(manejador.crear(declaracion, body)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('localizada en el extranjero exige país y limpia el RFC', async () => {
    await expect(
      manejador.crear(declaracion, {
        ...body,
        ubicacionInversionId: 2,
        rfcTitular: null,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      ...body,
      ubicacionInversionId: 2,
      paisUbicacionCuentaId: 7,
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({ rfcTitular: null, paisUbicacionCuentaId: 7 }),
    );
  });

  it('titular con terceros exige tipo, nombre y RFC; si no, limpia el tercero', async () => {
    await expect(
      manejador.crear(declaracion, { ...body, titularInversionId: 3 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      ...body,
      titularInversionId: 3,
      tipoTerceroId: 2,
      nombreTerceroMoral: 'empresa sa',
      rfcTerceroMoral: 'emp010101ab1',
    });
    expect(modelo.create).toHaveBeenLastCalledWith(
      expect.objectContaining({
        tipoDeTerceroId: 2,
        nombreDelTercero: 'EMPRESA SA',
        rfcTercero: 'EMP010101AB1',
      }),
    );
    await manejador.crear(declaracion, {
      ...body,
      tipoTerceroId: 1,
      nombreTerceroFisica: 'juan',
      rfcTerceroFisica: 'ROJJ010101AB1',
    });
    expect(modelo.create).toHaveBeenLastCalledWith(
      expect.objectContaining({
        tipoDeTerceroId: null,
        nombreDelTercero: null,
        rfcTercero: null,
      }),
    );
  });

  it('400 con saldo negativo o campos desconocidos', async () => {
    for (const malo of [
      { ...body, saldoALaFecha: -1 },
      { ...body, hack: 1 },
    ]) {
      await expect(manejador.crear(declaracion, malo)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    }
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('modificar una inversión enviada calcula el porcentaje contra el saldo inicial', async () => {
    const f = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    saldoModel.findOne.mockResolvedValue(null);
    saldoModel.create.mockResolvedValue({ saldo: '1000' });
    await manejador.actualizar(declaracion, 4, {
      ...body,
      saldoALaFecha: 1500,
    });
    expect(saldoModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ inversionesCuentasId: 4, saldo: '1000' }),
    );
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({
        tipoOperacionId: TIPO_OPERACION.MODIFICAR,
        porcentaje: '+50%',
      }),
    );
    saldoModel.findOne.mockResolvedValue({ saldo: '1000' });
    await manejador.actualizar(declaracion, 4, { ...body, saldoALaFecha: 250 });
    expect(f.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ porcentaje: '-75%' }),
    );
  });

  it('editar una inversión no enviada conserva su tipo y no calcula porcentaje', async () => {
    const f = fila();
    modelo.findOne.mockResolvedValue(f);
    await manejador.actualizar(declaracion, 4, body);
    const args = argumentoLlamada<Record<string, unknown>>(f.update);
    expect(args.tipoOperacionId).toBe(TIPO_OPERACION.AGREGAR);
    expect(args).not.toHaveProperty('porcentaje');
  });

  it('baja enviada exige motivo; no enviada se borra', async () => {
    const enviada = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(enviada);
    await expect(manejador.baja(declaracion, 4)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await manejador.baja(declaracion, 4, { motivoBajaId: 1 });
    expect(enviada.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajasId: 1,
      motivoBaja: null,
    });
    const nueva = fila();
    modelo.findOne.mockResolvedValue(nueva);
    await manejador.baja(declaracion, 4);
    expect(nueva.destroy).toHaveBeenCalled();
  });

  it('busca el registro filtrando por la declaración (sin IDOR)', async () => {
    modelo.findOne.mockResolvedValue(null);
    await expect(
      manejador.actualizar(declaracion, 77, body),
    ).rejects.toBeInstanceOf(NotFoundException);
    const where = argumentoLlamada(modelo.findOne, 0).where;
    expect(where).toMatchObject({ id: 77, declaracionId: 9 });
    expect(where[Op.or]).toBeDefined();
  });
});
