import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { DatosCurricularesManejador } from './datos-curriculares.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const body = {
  nivelId: 5,
  institucionEducativa: ' unam ',
  carreraArea: 'derecho',
  estatusId: 2,
  documentoId: 4,
  fechaDocumento: '2015-06-30',
  lugarUbicacionId: 1,
  observaciones: 'x',
};

describe('DatosCurricularesManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const motivoModel = { findAll: jest.fn(), count: jest.fn() };
  const catalogo = () => ({ findAll: jest.fn(), count: jest.fn() });
  const nivel = catalogo();
  const estatus = catalogo();
  const documento = catalogo();
  const lugar = catalogo();
  let manejador: DatosCurricularesManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new DatosCurricularesManejador(
      modelo as never,
      motivoModel as never,
      nivel as never,
      estatus as never,
      documento as never,
      lugar as never,
    );
    for (const c of [nivel, estatus, documento, lugar, motivoModel]) {
      c.count.mockResolvedValue(1);
    }
  });

  const fila = (extra = {}) => ({
    id: 4,
    enviado: false,
    tipoOperacionId: TIPO_OPERACION.AGREGAR,
    update: jest.fn(),
    destroy: jest.fn(),
    ...extra,
  });

  it('crea con AGREGAR, polimórfico de la declaración y textos en mayúsculas', async () => {
    await manejador.crear(declaracion, body);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        institucionEducativa: 'UNAM',
        carreraArea: 'DERECHO',
        curricularId: 9,
        curricularType: 'App\\Declaracion',
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      }),
    );
  });

  it('primaria/secundaria/bachillerato: no pide ni guarda carrera', async () => {
    await manejador.crear(declaracion, {
      ...body,
      nivelId: 2,
      carreraArea: 'algo',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({ carreraArea: null }),
    );
    await expect(
      manejador.crear(declaracion, { ...body, carreraArea: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('cursando: sin documento ni fecha; otro estatus los exige', async () => {
    await manejador.crear(declaracion, {
      ...body,
      estatusId: 1,
      documentoId: 3,
      fechaDocumento: '2015-06-30',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({ documentoId: null, fechaDocumento: null }),
    );
    await expect(
      manejador.crear(declaracion, { ...body, documentoId: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...body, fechaDocumento: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('400 con fecha futura o inválida', async () => {
    await expect(
      manejador.crear(declaracion, { ...body, fechaDocumento: '2999-01-01' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...body, fechaDocumento: '2020-02-30' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('400 si un catálogo no existe o hay campos desconocidos', async () => {
    nivel.count.mockResolvedValue(0);
    await expect(manejador.crear(declaracion, body)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    nivel.count.mockResolvedValue(1);
    await expect(
      manejador.crear(declaracion, { ...body, hack: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('actualizar una fila enviada la pasa a MODIFICAR', async () => {
    const f = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    await manejador.actualizar(declaracion, 4, body);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
  });

  it('baja enviada: exige motivo y guarda en motivoBajaId', async () => {
    const f = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    await expect(manejador.baja(declaracion, 4)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await manejador.baja(declaracion, 4, { motivoBajaId: 2 });
    expect(f.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajaId: 2,
      motivoBaja: null,
    });
  });

  it('baja no enviada: borrado lógico', async () => {
    const f = fila();
    modelo.findOne.mockResolvedValue(f);
    await manejador.baja(declaracion, 4);
    expect(f.destroy).toHaveBeenCalled();
  });

  it('busca siempre filtrando por la declaración (sin IDOR)', async () => {
    modelo.findOne.mockResolvedValue(null);
    await expect(manejador.baja(declaracion, 77)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    const where = argumentoLlamada(modelo.findOne, 0).where;
    expect(where).toMatchObject({
      id: 77,
      curricularId: 9,
      curricularType: 'App\\Declaracion',
    });
    expect(where[Op.or]).toBeDefined();
  });

  it('tieneDatos cuenta solo filas vigentes', async () => {
    modelo.count.mockResolvedValue(0);
    expect(await manejador.tieneDatos(declaracion)).toBe(false);
    modelo.count.mockResolvedValue(2);
    expect(await manejador.tieneDatos(declaracion)).toBe(true);
  });
});
