import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { BienesMueblesManejador } from './bienes-muebles.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const body = {
  titularBienId: 1,
  tipoBienId: 1,
  transmisorPropiedadId: 1,
  nombreTransmisor: ' juan pérez ',
  relacionTransmisorId: 3,
  descripcionBien: 'sala de piel',
  formaAdquisicionId: 1,
  formaPagoId: 2,
  valorAdquisicion: '5,000.50',
  tipoMonedaId: 101,
  fechaAdquisicion: '2020-01-02',
};

const catalogo = () => ({
  count: jest.fn().mockResolvedValue(1),
  findAll: jest.fn().mockResolvedValue([]),
});

describe('BienesMueblesManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const motivo = catalogo();
  const cats = Array.from({ length: 7 }, catalogo);
  let manejador: BienesMueblesManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    for (const c of [motivo, ...cats]) {
      c.count.mockResolvedValue(1);
      c.findAll.mockResolvedValue([]);
    }
    manejador = new BienesMueblesManejador(
      modelo as never,
      motivo as never,
      ...(cats as [never, never, never, never, never, never, never]),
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

  it('crea con tipo AGREGAR, la FK de la declaración y textos en mayúsculas', async () => {
    await manejador.crear(declaracion, body);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        declaracionId: 9,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        nombreTransmisor: 'JUAN PÉREZ',
        descripcionBien: 'SALA DE PIEL',
        valorAdquisicion: 5000.5,
      }),
    );
  });

  it('forma de adquisición sin pago (donación) limpia pago, valor y moneda', async () => {
    await manejador.crear(declaracion, {
      ...body,
      formaAdquisicionId: 3,
      formaPagoId: null,
      valorAdquisicion: null,
      tipoMonedaId: null,
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        formaPagoId: null,
        valorAdquisicion: null,
        tipoMonedaId: null,
      }),
    );
  });

  it('transmisor persona moral: guarda la razón social y borra el nombre', async () => {
    await manejador.crear(declaracion, {
      ...body,
      transmisorPropiedadId: 2,
      nombreTransmisor: 'juan',
      denominacionRsTransmisor: 'sa de cv',
      rfcTransmisorM: 'abc010101xyz',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        nombreTransmisor: null,
        denominacionRsTransmisor: 'SA DE CV',
        rfcTransmisor: 'ABC010101XYZ',
      }),
    );
  });

  it('titular distinto de copropiedad limpia los datos del tercero', async () => {
    await manejador.crear(declaracion, {
      ...body,
      tipoTerceroId: 1,
      nombreTercero: 'pedro',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({ tipoTerceroId: null, nombreTercero: null }),
    );
  });

  it('exige el tercero cuando el titular es copropiedad con terceros', async () => {
    await expect(
      manejador.crear(declaracion, { ...body, titularBienId: 6 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('exige especifique con tipo «otros» y descripción con los demás', async () => {
    await expect(
      manejador.crear(declaracion, {
        ...body,
        tipoBienId: 6,
        descripcionBien: null,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...body, descripcionBien: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('400 con montos negativos, fecha futura o campos desconocidos', async () => {
    for (const malo of [
      { ...body, valorAdquisicion: -1 },
      { ...body, fechaAdquisicion: '2999-01-01' },
      { ...body, hack: 1 },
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

  it('baja enviada exige motivo y marca tipo BAJA con motivo_bajas_id', async () => {
    const f = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    await expect(manejador.baja(declaracion, 4, {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await manejador.baja(declaracion, 4, { motivoBajaId: 2 });
    expect(f.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajasId: 2,
      motivoBaja: null,
    });
  });

  it('baja no enviada: borrado lógico sin pedir motivo', async () => {
    const f = fila();
    modelo.findOne.mockResolvedValue(f);
    await manejador.baja(declaracion, 4);
    expect(f.destroy).toHaveBeenCalled();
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
