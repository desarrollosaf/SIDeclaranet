import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { ParticipacionEmpresasManejador } from './participacion-empresas.manejador';
import { ArgConsulta, argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const body = {
  relacionTransmisoresId: 3,
  nombreEmpresa: ' consultora s.a. ',
  rfcEmpresa: 'xax010101010',
  porcentaje: '10',
  tipoParticipacionId: 1,
  tipoSociedadId: 1,
  especifiqueSociedad: 'capital variable',
  tipoModalidadId: 1,
  tipoRespuestaId: 2,
  partUbicacionId: 1,
  sectorProductivoId: 3,
  entidadId: 15,
};

describe('ParticipacionEmpresasManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const motivoBajaModel = { findAll: jest.fn(), count: jest.fn() };
  // Catálogos en el orden del constructor.
  const catalogos = Array.from({ length: 9 }, () => ({
    findAll: jest.fn(),
    count: jest.fn(),
  }));
  let manejador: ParticipacionEmpresasManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new (
      ParticipacionEmpresasManejador as unknown as new (
        ...args: unknown[]
      ) => ParticipacionEmpresasManejador
    )(modelo, motivoBajaModel, ...(catalogos as never[]));
    catalogos.forEach((c) => {
      c.count.mockResolvedValue(1);
      c.findAll.mockResolvedValue([]);
    });
    motivoBajaModel.count.mockResolvedValue(1);
    motivoBajaModel.findAll.mockResolvedValue([]);
  });

  const fila = (extra = {}) => ({
    id: 4,
    enviado: false,
    tipoOperacionId: TIPO_OPERACION.AGREGAR,
    update: jest.fn(),
    destroy: jest.fn(),
    ...extra,
  });

  const creado = () => argumentoLlamada<Record<string, unknown>>(modelo.create);

  it('crea con tipo AGREGAR, ligado a la declaración y textos en mayúsculas', async () => {
    await manejador.crear(declaracion, body);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        declaracionId: 9,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        nombreEmpresa: 'CONSULTORA S.A.',
        rfcEmpresa: 'XAX010101010',
        porcentaje: 10,
      }),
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

  it('editar un registro no enviado conserva su tipo', async () => {
    const f = fila();
    modelo.findOne.mockResolvedValue(f);
    await manejador.actualizar(declaracion, 4, body);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.AGREGAR }),
    );
  });

  it('baja de registro enviado: tipo BAJA con motivo, sin borrar', async () => {
    const f = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    await manejador.baja(declaracion, 4, { motivoBajaId: 1 });
    expect(f.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajasId: 1,
      motivoBaja: null,
    });
    expect(f.destroy).not.toHaveBeenCalled();
  });

  it('baja de registro enviado exige motivo y especificarlo si es "otro"', async () => {
    modelo.findOne.mockResolvedValue(fila({ enviado: true }));
    await expect(manejador.baja(declaracion, 4)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      manejador.baja(declaracion, 4, { motivoBajaId: 4 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    const f = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    await manejador.baja(declaracion, 4, {
      motivoBajaId: 4,
      motivoBaja: 'se vendió',
    });
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ motivoBajasId: 4, motivoBaja: 'SE VENDIÓ' }),
    );
  });

  it('baja de registro no enviado: borrado lógico', async () => {
    const f = fila();
    modelo.findOne.mockResolvedValue(f);
    await manejador.baja(declaracion, 4);
    expect(f.destroy).toHaveBeenCalled();
    expect(f.update).not.toHaveBeenCalled();
  });

  it('busca el registro filtrando por la declaración (sin IDOR)', async () => {
    modelo.findOne.mockResolvedValue(null);
    await expect(manejador.baja(declaracion, 77)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      manejador.actualizar(declaracion, 77, body),
    ).rejects.toBeInstanceOf(NotFoundException);
    for (const [arg] of modelo.findOne.mock.calls as [ArgConsulta][]) {
      const where = arg.where;
      expect(where).toMatchObject({ id: 77, declaracionId: 9 });
      expect(where[Op.or]).toBeDefined();
    }
  });

  it('400 con campos faltantes o desconocidos', async () => {
    await expect(manejador.crear(declaracion, {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      manejador.crear(declaracion, { ...body, hack: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('400 si un catálogo no existe', async () => {
    catalogos.forEach((c) => c.count.mockResolvedValue(0));
    await expect(manejador.crear(declaracion, body)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('tieneDatos cuenta solo registros vigentes (tipo distinto de 4)', async () => {
    modelo.count.mockResolvedValue(1);
    expect(await manejador.tieneDatos(declaracion)).toBe(true);
    const where = argumentoLlamada(modelo.count, 0).where;
    expect(where.declaracionId).toBe(9);
    expect(where[Op.or]).toEqual([
      { tipoOperacionId: null },
      { tipoOperacionId: { [Op.ne]: TIPO_OPERACION.BAJA } },
    ]);
  });

  it('obtener trae los catálogos y los motivos de baja', async () => {
    modelo.findAll.mockResolvedValue([fila({ enviado: true })]);
    const datos = await manejador.obtener(declaracion);
    expect(datos.registros[0]).toMatchObject({ id: 4, enviado: true });
    expect(datos.catalogos).toHaveProperty('motivosBaja');
    expect(Object.keys(datos.catalogos)).toEqual(
      expect.arrayContaining([
        'titulares',
        'tiposParticipacion',
        'sectores',
        'entidades',
        'paises',
      ]),
    );
  });

  it('limpia lo que no aplica: sin remuneración no hay monto, en México no hay país', async () => {
    await manejador.crear(declaracion, {
      ...body,
      participacionOtro: 'cuñado',
      montoMensual: 500,
      especSector: 'x',
      paisId: 4,
    });
    expect(creado()).toMatchObject({
      participacionOtro: null,
      montoMensual: null,
      especSector: null,
      entidadId: 15,
      paisId: null,
    });
  });

  it('con remuneración exige monto; con "otro" exige especificar', async () => {
    await expect(
      manejador.crear(declaracion, { ...body, tipoRespuestaId: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...body, relacionTransmisoresId: 20 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      ...body,
      tipoRespuestaId: 1,
      montoMensual: '1,200',
      relacionTransmisoresId: 20,
      participacionOtro: 'cuñado',
    });
    expect(creado()).toMatchObject({
      montoMensual: 1200,
      participacionOtro: 'CUÑADO',
    });
  });

  it('en el extranjero guarda el país y no la entidad', async () => {
    await manejador.crear(declaracion, {
      ...body,
      partUbicacionId: 2,
      entidadId: null,
      paisId: 4,
    });
    expect(creado()).toMatchObject({ entidadId: null, paisId: 4 });
  });

  it('el titular 19 no se acepta; el porcentaje va de 1 a 100 y el RFC es de 12', async () => {
    await expect(
      manejador.crear(declaracion, { ...body, relacionTransmisoresId: 19 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...body, porcentaje: 101 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...body, rfcEmpresa: 'ABC' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
