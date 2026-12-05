import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { ViajesManejador } from './viajes.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const cuerpo = {
  nombrePariente: ' luis ',
  primerApellido: 'ruiz',
  cumpleanosPariente: '1985-03-04',
  rfcPariente: 'ruil850304abc',
  tipoResponsableId: 3,
  tipoTerceroId: 1,
  nombreTercero: 'juan robles',
  rfcTercero: 'robj700101abc',
  ambitoTerceroId: 2,
  sectorProductivoId: 3,
  lugarViajeId: 1,
  motivoViajeId: 1,
  montoViaje: '5000',
  tipoMonedaId: 101,
};

describe('ViajesManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const catalogo = () => ({ findAll: jest.fn(), count: jest.fn() });
  const catalogos = {
    motivoBaja: catalogo(),
    parentesco: catalogo(),
    regimen: catalogo(),
    ambito: catalogo(),
    nivel: catalogo(),
    ente: catalogo(),
    sector: catalogo(),
    lugar: catalogo(),
    motivo: catalogo(),
    moneda: catalogo(),
  };
  let manejador: ViajesManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new ViajesManejador(
      modelo as never,
      catalogos.motivoBaja as never,
      catalogos.parentesco as never,
      catalogos.regimen as never,
      catalogos.ambito as never,
      catalogos.nivel as never,
      catalogos.ente as never,
      catalogos.sector as never,
      catalogos.lugar as never,
      catalogos.motivo as never,
      catalogos.moneda as never,
    );
    for (const c of Object.values(catalogos)) c.count.mockResolvedValue(1);
  });

  const fila = (extra = {}) => ({
    id: 4,
    enviado: false,
    tipoOperacionId: TIPO_OPERACION.AGREGAR,
    update: jest.fn(),
    destroy: jest.fn(),
    ...extra,
  });

  it('tercero persona física en ámbito privado: crea y limpia lo del ámbito público', async () => {
    await manejador.crear(declaracion, {
      ...cuerpo,
      razonSocialTercero: 'sobrante',
      nombreAdscripcion: 'sobrante',
      empleoCargo: 'sobrante',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        declaracionId: 9,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        nombrePariente: 'LUIS',
        rfcTercero: 'ROBJ700101ABC',
        nombreTercero: 'JUAN ROBLES',
        razonSocialTercero: null,
        sectorProductivoId: 3,
        nivelGobiernoId: null,
        nombreEntePublicoId: null,
        nombreAdscripcion: null,
        empleoCargo: null,
        especifiqueAmbito: null,
        montoViaje: 5000,
      }),
    );
  });

  it('tercero persona moral en ámbito público pide razón social, RFC de 12 y datos del ente', async () => {
    const moral = {
      ...cuerpo,
      tipoTerceroId: 2,
      nombreTercero: undefined,
      razonSocialTercero: 'viajes sa',
      rfcTercero: 'via010101ab1',
      ambitoTerceroId: 1,
      sectorProductivoId: undefined,
    };
    await expect(manejador.crear(declaracion, moral)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await manejador.crear(declaracion, {
      ...moral,
      nivelGobiernoId: 1,
      nombreEntePublicoId: 20,
      nombreAdscripcion: 'dirección',
      empleoCargo: 'director',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        razonSocialTercero: 'VIAJES SA',
        nombreTercero: null,
        nivelGobiernoId: 1,
        nombreEntePublicoId: '20',
        sectorProductivoId: null,
      }),
    );
  });

  it('el RFC del tercero se valida según su tipo de persona', async () => {
    await expect(
      manejador.crear(declaracion, { ...cuerpo, rfcTercero: 'via010101ab1' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('ámbito «otro» pide especificar; sector «otro», motivo «otro» y relación «otro» también', async () => {
    for (const extra of [
      { ambitoTerceroId: 3, sectorProductivoId: undefined },
      { sectorProductivoId: 17 },
      { motivoViajeId: 5 },
      { tipoResponsableId: 23 },
    ]) {
      await expect(
        manejador.crear(declaracion, { ...cuerpo, ...extra }),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
    await manejador.crear(declaracion, {
      ...cuerpo,
      ambitoTerceroId: 3,
      sectorProductivoId: undefined,
      especifiqueAmbito: 'organismo',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        especifiqueAmbito: 'ORGANISMO',
        sectorProductivoId: null,
      }),
    );
  });

  it('400 con ámbito 4, relación 19, catálogo inexistente o fecha futura', async () => {
    await expect(
      manejador.crear(declaracion, { ...cuerpo, ambitoTerceroId: 4 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...cuerpo, tipoResponsableId: 19 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, {
        ...cuerpo,
        cumpleanosPariente: '2999-01-01',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    catalogos.motivo.count.mockResolvedValue(0);
    await expect(manejador.crear(declaracion, cuerpo)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('editar una fila enviada la pasa a MODIFICAR', async () => {
    const f = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    await manejador.actualizar(declaracion, 4, cuerpo);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
  });

  it('baja: enviada exige motivo; no enviada se borra', async () => {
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
    const libre = fila();
    modelo.findOne.mockResolvedValue(libre);
    await manejador.baja(declaracion, 4);
    expect(libre.destroy).toHaveBeenCalled();
  });

  it('busca el registro filtrando por la declaración (sin IDOR)', async () => {
    modelo.findOne.mockResolvedValue(null);
    await expect(manejador.baja(declaracion, 77)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    const where = argumentoLlamada(modelo.findOne, 0).where;
    expect(where).toMatchObject({ id: 77, declaracionId: 9 });
    expect(where[Op.or]).toBeDefined();
  });
});
