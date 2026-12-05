import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { DonativosManejador } from './donativos.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const cuerpo = {
  tipoDonativosId: 1,
  titularId: 2,
  formaRecepcionId: 1,
  montoDonativo: '1500',
  tipoMondedaId: 101,
};

describe('DonativosManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const catalogo = () => ({ findAll: jest.fn(), count: jest.fn() });
  const catalogos = {
    motivoBaja: catalogo(),
    tipoDonativo: catalogo(),
    titular: catalogo(),
    forma: catalogo(),
    moneda: catalogo(),
  };
  let manejador: DonativosManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new DonativosManejador(
      modelo as never,
      catalogos.motivoBaja as never,
      catalogos.tipoDonativo as never,
      catalogos.titular as never,
      catalogos.forma as never,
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

  it('crea con AGREGAR, filtro de la declaración y monto numérico', async () => {
    await manejador.crear(declaracion, cuerpo);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        declaracionId: 9,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        montoDonativo: 1500,
        especifiqueDependiente: null,
        especifiqueFundacion: null,
        especifiqueOtro: null,
        especifiqueDonativo: null,
        observaciones: null,
      }),
    );
  });

  it('titular dependiente (7) o fundación (20) exige su especifique y limpia el otro', async () => {
    await expect(
      manejador.crear(declaracion, { ...cuerpo, titularId: 7 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      ...cuerpo,
      titularId: 20,
      especifiqueFundacion: 'protección canina',
      especifiqueDependiente: 'sobrante',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        especifiqueFundacion: 'PROTECCIÓN CANINA',
        especifiqueDependiente: null,
      }),
    );
  });

  it('forma en especie (2) pide el donativo y otro (3) pide especificar', async () => {
    await expect(
      manejador.crear(declaracion, { ...cuerpo, formaRecepcionId: 2 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...cuerpo, formaRecepcionId: 3 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      ...cuerpo,
      formaRecepcionId: 2,
      especifiqueDonativo: 'laptop',
      especifiqueOtro: 'sobrante',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        especifiqueDonativo: 'LAPTOP',
        especifiqueOtro: null,
      }),
    );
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
    await manejador.baja(declaracion, 4, {
      motivoBajaId: 4,
      motivoBaja: 'error de captura',
    });
    expect(enviada.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajasId: 4,
      motivoBaja: 'ERROR DE CAPTURA',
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

  it('400 con catálogo inexistente, monto inválido o campos desconocidos', async () => {
    catalogos.moneda.count.mockResolvedValue(0);
    await expect(manejador.crear(declaracion, cuerpo)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    catalogos.moneda.count.mockResolvedValue(1);
    await expect(
      manejador.crear(declaracion, { ...cuerpo, montoDonativo: -5 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...cuerpo, hack: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });
});
