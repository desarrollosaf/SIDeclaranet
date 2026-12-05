import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { BeneficiosPrivadosManejador } from './beneficios-privados.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const cuerpoMonetario = {
  tipoBeneficioId: 1,
  beneficiarioId: 2,
  sectorId: 3,
  otorganteId: 1,
  nombreOtorgante: ' juan pérez ',
  rfcOtorgante: 'pexj800101abc',
  formaRecepcionId: 1,
  tipoMonedasId: 101,
  montoMensual: '10,000',
  aclaraciones: 'nota',
};

describe('BeneficiosPrivadosManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const catalogo = () => ({ findAll: jest.fn(), count: jest.fn() });
  const motivoBaja = catalogo();
  const tipoBeneficio = catalogo();
  const beneficiario = catalogo();
  const sector = catalogo();
  const regimen = catalogo();
  const formaRecepcion = catalogo();
  const moneda = catalogo();
  let manejador: BeneficiosPrivadosManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new BeneficiosPrivadosManejador(
      modelo as never,
      motivoBaja as never,
      tipoBeneficio as never,
      beneficiario as never,
      sector as never,
      regimen as never,
      formaRecepcion as never,
      moneda as never,
    );
    for (const c of [
      motivoBaja,
      tipoBeneficio,
      beneficiario,
      sector,
      regimen,
      formaRecepcion,
      moneda,
    ]) {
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

  it('crea con AGREGAR, filtro de la declaración, mayúsculas y monto numérico', async () => {
    await manejador.crear(declaracion, cuerpoMonetario);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        declaracionId: 9,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        nombreOtorgante: 'JUAN PÉREZ',
        rfcOtorgante: 'PEXJ800101ABC',
        montoMensual: 10000,
        tipoMonedasId: 101,
        especie: null,
      }),
    );
  });

  it('en especie guarda la descripción y limpia moneda y monto', async () => {
    await manejador.crear(declaracion, {
      ...cuerpoMonetario,
      formaRecepcionId: 2,
      especie: 'despensa',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        especie: 'DESPENSA',
        tipoMonedasId: null,
        montoMensual: null,
      }),
    );
  });

  it('otorgante moral pide razón social y RFC de 12 y limpia los de persona física', async () => {
    await expect(
      manejador.crear(declaracion, { ...cuerpoMonetario, otorganteId: 2 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      ...cuerpoMonetario,
      otorganteId: 2,
      razonSocialOtorgante: 'desarrollo sa',
      rfcOtorganteM: 'abc010101xy1',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        razonSocialOtorgante: 'DESARROLLO SA',
        rfcOtorganteM: 'ABC010101XY1',
        nombreOtorgante: null,
        rfcOtorgante: null,
      }),
    );
  });

  it('«otro» en tipo, beneficiario o sector exige especificar', async () => {
    for (const extra of [
      { tipoBeneficioId: 4 },
      { beneficiarioId: 18 },
      { sectorId: 17 },
    ]) {
      await expect(
        manejador.crear(declaracion, { ...cuerpoMonetario, ...extra }),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('editar una fila enviada la pasa a MODIFICAR', async () => {
    const f = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    await manejador.actualizar(declaracion, 4, cuerpoMonetario);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
  });

  it('baja de fila enviada: exige motivo y guarda motivo_bajas_id', async () => {
    const f = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    await expect(manejador.baja(declaracion, 4)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      manejador.baja(declaracion, 4, { motivoBajaId: 4 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.baja(declaracion, 4, {
      motivoBajaId: 4,
      motivoBaja: 'ya no aplica',
    });
    expect(f.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajasId: 4,
      motivoBaja: 'YA NO APLICA',
    });
    expect(f.destroy).not.toHaveBeenCalled();
  });

  it('baja de fila no enviada: borrado lógico sin pedir motivo', async () => {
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
    expect(where).toMatchObject({ id: 77, declaracionId: 9 });
    expect(where[Op.or]).toBeDefined();
  });

  it('400 si un catálogo no existe', async () => {
    regimen.count.mockResolvedValue(0);
    await expect(
      manejador.crear(declaracion, cuerpoMonetario),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('400 con campos faltantes, desconocidos o monto con decimales', async () => {
    await expect(
      manejador.crear(declaracion, { tipoBeneficioId: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...cuerpoMonetario, hack: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...cuerpoMonetario, montoMensual: 10.5 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('obtener trae catálogos, motivos de baja y el nombre del otorgante para la lista', async () => {
    modelo.findAll.mockResolvedValue([
      {
        id: 4,
        enviado: false,
        tipoOperacionId: 1,
        nombreOtorgante: 'JUAN',
        razonSocialOtorgante: null,
      },
    ]);
    for (const c of [
      tipoBeneficio,
      beneficiario,
      sector,
      regimen,
      formaRecepcion,
      motivoBaja,
    ]) {
      c.findAll.mockResolvedValue([
        { get: (k: string) => (k === 'id' ? 1 : 'X') },
      ]);
    }
    moneda.findAll.mockResolvedValue([]);
    const datos = await manejador.obtener(declaracion);
    expect(datos.registros[0]).toMatchObject({
      id: 4,
      nombreOtorganteLista: 'JUAN',
    });
    expect(datos.catalogos.motivosBaja).toEqual([{ id: 1, nombre: 'X' }]);
    expect(datos.catalogos.otorgantes).toEqual([{ id: 1, nombre: 'X' }]);
  });
});
