import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { BienesInmueblesManejador } from './bienes-inmuebles.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const body = {
  tipoInmuebleId: 1,
  titularId: 1,
  porcentajePropiedad: 100,
  superficieTerreno: 120,
  unidadMedidaTerrenoId: 1,
  superficieConstruccion: 80,
  unidadMedidaConstruccionId: 1,
  formaAdquisicionId: 1,
  formaPagoId: 2,
  tipoTransmisorId: 1,
  nombreTransmisorF: ' juan robles ',
  relacionTransmisorId: 19,
  valorAdquisicion: 500000,
  valorConformeId: 1,
  tipoMonedaId: 101,
  fechaAdquisicion: '2020-01-02',
  datosRegistro: 'folio 10101010',
  ubicacionInmuebleId: 1,
  calle: 'av. independencia',
  numExt: '102',
  entidadId: 15,
  municipioId: 106,
  colonia: 'centro',
  codigoPostal: '50000',
};
const extranjero = {
  ...body,
  ubicacionInmuebleId: 2,
  calle: undefined,
  numExt: undefined,
  entidadId: undefined,
  municipioId: undefined,
  colonia: undefined,
  codigoPostal: undefined,
  calleExt: 'main st',
  numExtExt: '5',
  paisExt: 'estados unidos',
  entidadExt: 'texas',
  coloniaExt: 'downtown',
  codigoPostalExt: '75001',
};

const catalogo = () => ({
  count: jest.fn().mockResolvedValue(1),
  findAll: jest.fn().mockResolvedValue([]),
});

describe('BienesInmueblesManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const domicilio = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    destroy: jest.fn(),
  };
  const motivo = catalogo();
  // tipo inmueble, titular, régimen, unidad, adquisición, pago, relación, valor conforme,
  // moneda, ubicación, entidad, municipio
  const cats = Array.from({ length: 12 }, catalogo);
  let manejador: BienesInmueblesManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    for (const c of [motivo, ...cats]) {
      c.count.mockResolvedValue(1);
      c.findAll.mockResolvedValue([]);
    }
    modelo.create.mockResolvedValue({ id: 50 });
    manejador = new BienesInmueblesManejador(
      modelo as never,
      motivo as never,
      domicilio as never,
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

  it('crea el inmueble (polimórfico) y su domicilio en México con tipo AGREGAR', async () => {
    await manejador.crear(declaracion, body);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        inmuebleableId: 9,
        inmuebleableType: 'App\\Declaracion',
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        nombreRazonTransmisor: 'JUAN ROBLES',
        datosRegistro: 'FOLIO 10101010',
      }),
      expect.anything(),
    );
    expect(domicilio.create).toHaveBeenCalledWith(
      expect.objectContaining({
        domiciliableId: 50,
        domiciliableType: 'App\\BienInmueble',
        calle: 'AV. INDEPENDENCIA',
        entidadId: 15,
        municipioId: 106,
        pais: null,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      }),
      expect.anything(),
    );
  });

  it('domicilio en el extranjero: país y estado en texto, sin entidad ni municipio', async () => {
    await manejador.crear(declaracion, extranjero);
    expect(domicilio.create).toHaveBeenCalledWith(
      expect.objectContaining({
        calle: 'MAIN ST',
        pais: 'ESTADOS UNIDOS',
        entidad: 'TEXAS',
        codigoPostal: '75001',
        entidadId: null,
        municipioId: null,
      }),
      expect.anything(),
    );
  });

  it('400 si falta el domicilio que corresponde a la ubicación', async () => {
    await expect(
      manejador.crear(declaracion, { ...body, calle: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...extranjero, paisExt: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('400 si el municipio no pertenece a la entidad', async () => {
    cats[11].count.mockResolvedValue(0);
    await expect(manejador.crear(declaracion, body)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(cats[11].count).toHaveBeenCalledWith({
      where: { entidadId: 15, id: 106 },
    });
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('terreno no pide construcción; otro tipo sí', async () => {
    const terreno = {
      ...body,
      tipoInmuebleId: 8,
      superficieConstruccion: 50,
      unidadMedidaConstruccionId: 1,
    };
    await manejador.crear(declaracion, terreno);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        superficieConstruccion: null,
        unidadMedidaConstruccionId: null,
      }),
      expect.anything(),
    );
    await expect(
      manejador.crear(declaracion, { ...body, superficieConstruccion: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('tipo «otros» pide especifique; porcentaje fuera de 0 a 100 es 400', async () => {
    await expect(
      manejador.crear(declaracion, { ...body, tipoInmuebleId: 9 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    for (const p of [-1, 101, 250, null]) {
      await expect(
        manejador.crear(declaracion, { ...body, porcentajePropiedad: p }),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
  });

  it('porcentaje 0 vale (inmueble de la pareja o de un dependiente)', async () => {
    await manejador.crear(declaracion, { ...body, porcentajePropiedad: 0 });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({ porcentajePropiedad: 0 }),
      expect.anything(),
    );
  });

  it('donación (sin pago) limpia forma de pago, valor y moneda', async () => {
    await manejador.crear(declaracion, {
      ...body,
      formaAdquisicionId: 3,
      formaPagoId: 2,
      valorAdquisicion: 10,
      tipoMonedaId: 101,
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        formaPagoId: null,
        valorAdquisicion: null,
        tipoMonedaId: null,
      }),
      expect.anything(),
    );
  });

  it('transmisor moral exige razón social y RFC de 12; tercero solo con copropiedad', async () => {
    await expect(
      manejador.crear(declaracion, {
        ...body,
        tipoTransmisorId: 2,
        nombreTransmisorF: null,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      ...body,
      tipoTransmisorId: 2,
      nombreTransmisorF: null,
      nombreTransmisorM: 'inmobiliaria sa',
      rfcTransmisorM: 'inm010101ab1',
      tipoTerceroId: 1,
      nombreRazonTerceroFisica: 'pedro',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        nombreRazonTransmisor: 'INMOBILIARIA SA',
        rfcTransmisor: 'INM010101AB1',
        tipoTerceroId: null,
        nombreRazonTercero: null,
      }),
      expect.anything(),
    );
    await expect(
      manejador.crear(declaracion, { ...body, titularId: 6 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('editar un inmueble enviado lo pasa a MODIFICAR y actualiza su domicilio', async () => {
    const f = fila({ enviado: true });
    const dom = { enviado: false, tipoOperacionId: 1, update: jest.fn() };
    modelo.findOne.mockResolvedValue(f);
    domicilio.findOne.mockResolvedValue(dom);
    await manejador.actualizar(declaracion, 4, body);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
      expect.anything(),
    );
    expect(dom.update).toHaveBeenCalledWith(
      expect.objectContaining({ calle: 'AV. INDEPENDENCIA' }),
      expect.anything(),
    );
    expect(argumentoLlamada(domicilio.findOne, 0).where).toEqual({
      domiciliableId: 4,
      domiciliableType: 'App\\BienInmueble',
    });
  });

  it('baja enviada: tipo BAJA con motivo y conserva el domicilio', async () => {
    const f = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    await expect(manejador.baja(declaracion, 4)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await manejador.baja(declaracion, 4, { motivoBajaId: 2 });
    expect(f.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajasId: 2,
      motivoBaja: null,
    });
    expect(domicilio.destroy).not.toHaveBeenCalled();
  });

  it('baja no enviada: borra el inmueble y su domicilio', async () => {
    const f = fila();
    modelo.findOne.mockResolvedValue(f);
    await manejador.baja(declaracion, 4);
    expect(f.destroy).toHaveBeenCalled();
    expect(domicilio.destroy).toHaveBeenCalledWith({
      where: { domiciliableId: 4, domiciliableType: 'App\\BienInmueble' },
    });
  });

  it('busca el registro filtrando por la declaración (sin IDOR)', async () => {
    modelo.findOne.mockResolvedValue(null);
    await expect(
      manejador.actualizar(declaracion, 77, body),
    ).rejects.toBeInstanceOf(NotFoundException);
    const where = argumentoLlamada(modelo.findOne, 0).where;
    expect(where).toMatchObject({
      id: 77,
      inmuebleableId: 9,
      inmuebleableType: 'App\\Declaracion',
    });
    expect(where[Op.or]).toBeDefined();
  });

  it('obtener agrega a cada registro los campos de su domicilio', async () => {
    modelo.findAll.mockResolvedValue([
      { id: 4, ubicacionInmuebleId: 2, tipoTerceroId: null, get: jest.fn() },
    ]);
    domicilio.findAll.mockResolvedValue([
      { domiciliableId: 4, calle: 'MAIN ST', pais: 'EUA', entidad: 'TEXAS' },
    ]);
    const datos = await manejador.obtener(declaracion);
    expect(datos.registros[0]).toMatchObject({
      id: 4,
      calleExt: 'MAIN ST',
      paisExt: 'EUA',
      entidadExt: 'TEXAS',
      calle: null,
    });
    expect(datos.catalogos.entidades).toEqual([]);
  });
});
