import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { ApoyosPublicosManejador } from './apoyos-publicos.manejador';
import { ArgConsulta, argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const body = {
  titularApoyoId: 1,
  nombrePrograma: 'pensión para adultos',
  nombreInstitucion: 'sedesol',
  nivelOrdenGobiernoId: 1,
  tipoApoyoId: 1,
  formaRecepcionId: 1,
  tipoDeMonedaId: 1,
  especifiqueEspecie: 'cheque',
  montoMensual: '1,500',
};

describe('ApoyosPublicosManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const motivoBajaModel = { findAll: jest.fn(), count: jest.fn() };
  // Catálogos en el orden del constructor.
  const catalogos = Array.from({ length: 5 }, () => ({
    findAll: jest.fn(),
    count: jest.fn(),
  }));
  let manejador: ApoyosPublicosManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new (
      ApoyosPublicosManejador as unknown as new (
        ...args: unknown[]
      ) => ApoyosPublicosManejador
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
        nombrePrograma: 'PENSIÓN PARA ADULTOS',
        nombreInstitucion: 'SEDESOL',
        montoMensual: 1500,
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
        'nivelesGobierno',
        'tiposApoyo',
        'formasRecepcion',
        'monedas',
      ]),
    );
  });

  it('monetario guarda la moneda y descarta la especie', async () => {
    await manejador.crear(declaracion, body);
    expect(creado()).toMatchObject({
      tipoDeMonedaId: 1,
      especifiqueEspecie: null,
      especifiqueTitular: null,
      especifiqueApoyo: null,
    });
  });

  it('en especie exige especificar y descarta la moneda', async () => {
    await expect(
      manejador.crear(declaracion, {
        ...body,
        formaRecepcionId: 2,
        especifiqueEspecie: null,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, { ...body, formaRecepcionId: 2 });
    expect(creado()).toMatchObject({
      tipoDeMonedaId: null,
      especifiqueEspecie: 'CHEQUE',
    });
  });

  it('monetario sin moneda es 400; "otro" titular o apoyo piden especificar', async () => {
    await expect(
      manejador.crear(declaracion, { ...body, tipoDeMonedaId: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...body, titularApoyoId: 23 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...body, tipoApoyoId: 4 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('el titular 19 no se acepta y el monto debe ser entero no negativo', async () => {
    await expect(
      manejador.crear(declaracion, { ...body, titularApoyoId: 19 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...body, montoMensual: 10.5 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...body, montoMensual: -1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('las monedas van con MXN primero', async () => {
    const mx = { id: 2, valor: 'PESO', clave: 'MXN' };
    const us = { id: 1, valor: 'DÓLAR', clave: 'USD' };
    const eu = { id: 3, valor: 'EURO', clave: 'EUR' };
    catalogos[4].findAll.mockResolvedValue([us, eu, mx]);
    modelo.findAll.mockResolvedValue([]);
    const datos = await manejador.obtener(declaracion);
    expect(datos.catalogos.monedas.map((m) => m.id)).toEqual([2, 1, 3]);
  });
});
