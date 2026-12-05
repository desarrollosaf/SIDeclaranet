import { BadRequestException } from '@nestjs/common';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { PrestamoComodatoManejador } from './prestamo-comodato.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const inmueble = {
  tipoBienId: 2,
  tipoInmuebleId: 1,
  ubicacionInmuebleId: 1,
  calle: 'reforma',
  numExt: '10',
  entidadId: 15,
  municipioId: 106,
  colonia: 'centro',
  codigoPostal: '50000',
};
const vehiculo = {
  tipoBienId: 3,
  tipoVehiculoId: 1,
  vMarca: 'renault',
  vModelo: 'clío',
  vAno: 2006,
  vNumSerie: '1hgcm82633a004352',
  lugarRegistro: 2,
  vehiculoPais: 'estados unidos',
  tipoDePersona: 1,
  vNombreFisica: 'juan pérez',
  relacionDuenoTitularId: 3,
};

const mock = () => ({
  findAll: jest.fn(),
  findOne: jest.fn(),
  count: jest.fn(),
  create: jest.fn(),
});

describe('PrestamoComodatoManejador', () => {
  const modelo = mock();
  const motivoBaja = mock();
  const inmuebleModel = mock();
  const vehiculoModel = mock();
  const domicilioModel = mock();
  const catalogo = mock();
  const entidadModel = mock();
  const municipioModel = mock();
  let manejador: PrestamoComodatoManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new PrestamoComodatoManejador(
      modelo as never,
      motivoBaja as never,
      inmuebleModel as never,
      vehiculoModel as never,
      domicilioModel as never,
      catalogo as never, // tipo de bien
      catalogo as never, // tipo de inmueble
      catalogo as never, // tipo de vehículo
      catalogo as never, // ubicación
      catalogo as never, // lugar de registro
      catalogo as never, // régimen
      catalogo as never, // relación
      entidadModel as never,
      municipioModel as never,
    );
    catalogo.count.mockResolvedValue(1);
    motivoBaja.count.mockResolvedValue(1);
    motivoBaja.findAll.mockResolvedValue([]);
    entidadModel.count.mockResolvedValue(1);
    municipioModel.count.mockResolvedValue(1);
    modelo.create.mockResolvedValue({ id: 6 });
    inmuebleModel.findOne.mockResolvedValue(null);
    vehiculoModel.findOne.mockResolvedValue(null);
    domicilioModel.findOne.mockResolvedValue(null);
    inmuebleModel.create.mockResolvedValue({ id: 20 });
  });

  it('inmueble: crea el préstamo, el inmueble y su domicilio', async () => {
    await manejador.crear(declaracion, inmueble);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        declaracionId: 9,
        tipoBienId: 2,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      }),
    );
    expect(inmuebleModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        inmuebleableId: 6,
        inmuebleableType: 'App\\PrestamoComodato',
        tipoInmuebleId: 1,
        tipoInmueble: null,
      }),
    );
    expect(domicilioModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        domiciliableType: 'App\\BienInmueble',
        domiciliableId: 20,
        calle: 'REFORMA',
      }),
    );
    expect(vehiculoModel.create).not.toHaveBeenCalled();
  });

  it('inmueble en el extranjero pide domicilio extranjero completo', async () => {
    await expect(
      manejador.crear(declaracion, { ...inmueble, ubicacionInmuebleId: 2 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      tipoBienId: 2,
      tipoInmuebleId: 9,
      tipoInmueble: 'hacienda',
      ubicacionInmuebleId: 2,
      extCalle: 'main',
      extNumExt: '1',
      extPais: 'usa',
      extEstado: 'texas',
      extCiudad: 'austin',
      extCodigoPostal: '73301',
    });
    expect(inmuebleModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ tipoInmueble: 'HACIENDA' }),
    );
    expect(domicilioModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ pais: 'USA', entidadId: null }),
    );
  });

  it('vehículo: crea el vehículo ligado al préstamo, dueño persona física', async () => {
    await manejador.crear(declaracion, vehiculo);
    expect(vehiculoModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        vehiculosableId: 6,
        vehiculosableType: 'App\\PrestamoComodato',
        vMarca: 'RENAULT',
        vNumSerie: '1HGCM82633A004352',
        pais: 'ESTADOS UNIDOS',
        entidadesId: null,
        vNombreFisica: 'JUAN PÉREZ',
        vNombreMoral: null,
        vRfcMoral: null,
      }),
    );
    expect(inmuebleModel.create).not.toHaveBeenCalled();
  });

  it('vehículo con dueño persona moral exige nombre y RFC de 12', async () => {
    const moral = {
      ...vehiculo,
      tipoDePersona: 2,
      vNombreFisica: null,
      vNombreMoral: 'acme sa',
    };
    await expect(manejador.crear(declaracion, moral)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await manejador.crear(declaracion, { ...moral, vRfcMoral: 'acm010101ab1' });
    expect(vehiculoModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        vNombreMoral: 'ACME SA',
        vRfcMoral: 'ACM010101AB1',
      }),
    );
  });

  it('el mueble (1) y los tipos desconocidos son 400', async () => {
    await expect(
      manejador.crear(declaracion, { tipoBienId: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('al cambiar de vehículo a inmueble borra el vehículo', async () => {
    const f = { id: 6, enviado: true, tipoOperacionId: 3, update: jest.fn() };
    modelo.findOne.mockResolvedValue(f);
    const v = { destroy: jest.fn() };
    vehiculoModel.findOne.mockResolvedValue(v);
    await manejador.actualizar(declaracion, 6, inmueble);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
    expect(v.destroy).toHaveBeenCalledWith({ force: true });
    expect(argumentoLlamada(modelo.findOne, 0).where).toMatchObject({
      id: 6,
      declaracionId: 9,
    });
  });

  it('baja de un préstamo enviado exige motivo', async () => {
    const f = { enviado: true, update: jest.fn(), destroy: jest.fn() };
    modelo.findOne.mockResolvedValue(f);
    await expect(manejador.baja(declaracion, 6, {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await manejador.baja(declaracion, 6, { motivoBajaId: 1 });
    expect(f.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajasId: 1,
      motivoBaja: null,
    });
  });

  it('el catálogo de tipo de bien no ofrece el mueble', async () => {
    modelo.findAll.mockResolvedValue([]);
    catalogo.findAll.mockResolvedValue([
      { get: (k: string) => (k === 'id' ? 1 : 'MUEBLE') },
      { get: (k: string) => (k === 'id' ? 2 : 'INMUEBLE') },
    ]);
    entidadModel.findAll.mockResolvedValue([]);
    const datos = await manejador.obtener(declaracion);
    expect(datos.catalogos.tiposBien).toEqual([{ id: 2, nombre: 'INMUEBLE' }]);
  });
});
