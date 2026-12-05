import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { DomicilioManejador } from './domicilio.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const body = {
  calle: ' av. independencia ',
  numExt: '102',
  entidadId: 15,
  municipioId: 106,
  colonia: 'centro',
  codigoPostal: '50000',
};

describe('DomicilioManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const entidadModel = { findAll: jest.fn(), count: jest.fn() };
  const municipioModel = { findAll: jest.fn(), count: jest.fn() };
  let manejador: DomicilioManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new DomicilioManejador(
      modelo as never,
      entidadModel as never,
      municipioModel as never,
    );
    entidadModel.count.mockResolvedValue(1);
    municipioModel.count.mockResolvedValue(1);
  });

  const fila = (extra = {}) => ({
    id: 4,
    enviado: false,
    tipoOperacionId: TIPO_OPERACION.AGREGAR,
    update: jest.fn(),
    destroy: jest.fn(),
    ...extra,
  });

  it('crea con tipo AGREGAR, polimórfico y textos en mayúsculas', async () => {
    modelo.findOne.mockResolvedValue(null);
    await manejador.guardar(declaracion, body);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        calle: 'AV. INDEPENDENCIA',
        colonia: 'CENTRO',
        domiciliableId: 9,
        domiciliableType: 'App\\Declaracion',
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      }),
    );
  });

  it('actualizar una fila enviada la pasa a MODIFICAR', async () => {
    const f = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    await manejador.guardar(declaracion, body);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
  });

  it('actualizar una fila no enviada conserva su tipo', async () => {
    const f = fila();
    modelo.findOne.mockResolvedValue(f);
    await manejador.guardar(declaracion, body);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.AGREGAR }),
    );
  });

  it('baja de fila enviada: tipo BAJA sin borrar', async () => {
    const f = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    await manejador.baja(declaracion, 4);
    expect(f.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
    });
    expect(f.destroy).not.toHaveBeenCalled();
  });

  it('baja de fila no enviada: borrado lógico', async () => {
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
    const where = argumentoLlamada(modelo.findOne, 0).where;
    expect(where).toMatchObject({
      id: 77,
      domiciliableId: 9,
      domiciliableType: 'App\\Declaracion',
    });
    expect(where[Op.or]).toBeDefined();
  });

  it('400 si el municipio no pertenece a la entidad', async () => {
    municipioModel.count.mockResolvedValue(0);
    await expect(manejador.guardar(declaracion, body)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(municipioModel.count).toHaveBeenCalledWith({
      where: { entidadId: 15, id: 106 },
    });
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('400 con campos faltantes o desconocidos', async () => {
    await expect(
      manejador.guardar(declaracion, { calle: 'x' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.guardar(declaracion, { ...body, hack: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.guardar(declaracion, { ...body, codigoPostal: '123' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('tieneDatos cuenta solo filas vigentes (tipo distinto de 4)', async () => {
    modelo.count.mockResolvedValue(1);
    expect(await manejador.tieneDatos(declaracion)).toBe(true);
    const where = argumentoLlamada(modelo.count, 0).where;
    expect(where[Op.or]).toEqual([
      { tipoOperacionId: null },
      { tipoOperacionId: { [Op.ne]: TIPO_OPERACION.BAJA } },
    ]);
  });

  it('obtener precarga los municipios de la entidad guardada', async () => {
    modelo.findAll.mockResolvedValue([
      { id: 4, entidadId: 15, calle: 'A', get: jest.fn() },
    ]);
    entidadModel.findAll.mockResolvedValue([
      { get: (k: string) => (k === 'id' ? 15 : 'MÉXICO') },
    ]);
    municipioModel.findAll.mockResolvedValue([]);
    const datos = await manejador.obtener(declaracion);
    expect(datos.registros[0]).toMatchObject({ id: 4, entidadId: 15 });
    expect(datos.catalogos.entidades).toEqual([{ id: 15, nombre: 'MÉXICO' }]);
    expect(municipioModel.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ where: { entidadId: 15 } }),
    );
  });
});
