import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import {
  EXPERIENCIABLE_INTERES,
  InteresesPersonalesManejador,
} from './intereses-personales.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const cuerpo = {
  nombre: ' carlos ',
  primerApellido: 'pérez',
  segundoApellido: 'juárez',
  fechaNacimiento: '1980-05-17',
  rfc: 'pejc800517abc',
  parentescoRelacionesId: 3,
  respuestasId: 2,
  curp: 'pejc800517hmcrrr09',
  ambitoSectorId: 1,
  nivelOrdenGobiernoId: 2,
  ambitoPublicoId: 1,
  entePublico: 'secretaría de finanzas',
  areaAdscripcion: 'tesorería',
  cargoComision: 'analista',
  funcionPricipal: 'conciliación',
  fechaIngreso: '2015-01-01',
};

describe('InteresesPersonalesManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const catalogo = () => ({ findAll: jest.fn(), count: jest.fn() });
  const actividad = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
  };
  const catalogos = {
    motivoBaja: catalogo(),
    parentesco: catalogo(),
    respuesta: catalogo(),
    ambitoSector: catalogo(),
    nivel: catalogo(),
    ambitoPublico: catalogo(),
  };
  let manejador: InteresesPersonalesManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new InteresesPersonalesManejador(
      modelo as never,
      catalogos.motivoBaja as never,
      actividad as never,
      catalogos.parentesco as never,
      catalogos.respuesta as never,
      catalogos.ambitoSector as never,
      catalogos.nivel as never,
      catalogos.ambitoPublico as never,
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

  it('crea el familiar y su actividad laboral polimórfica con AGREGAR', async () => {
    modelo.create.mockResolvedValue({ id: 55 });
    await manejador.crear(declaracion, cuerpo);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        declaracionId: 9,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        nombre: 'CARLOS',
        rfc: 'PEJC800517ABC',
        curp: 'PEJC800517HMCRRR09',
        otroEspecifique: null,
      }),
    );
    expect(actividad.create).toHaveBeenCalledWith(
      expect.objectContaining({
        experienciableId: 55,
        experienciableType: EXPERIENCIABLE_INTERES,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        entePublico: 'SECRETARÍA DE FINANZAS',
        fechaIngreso: '2015-01-01',
      }),
    );
  });

  it('CURP solo si no es extranjero (respuesta 2); relación «otro» (23) pide especificar', async () => {
    await expect(
      manejador.crear(declaracion, { ...cuerpo, curp: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
    modelo.create.mockResolvedValue({ id: 56 });
    await manejador.crear(declaracion, {
      ...cuerpo,
      respuestasId: 1,
      curp: 'pejc800517hmcrrr09',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({ curp: null }),
    );
    await expect(
      manejador.crear(declaracion, { ...cuerpo, parentescoRelacionesId: 23 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('400 con parentesco 19, ámbito distinto de público, fechas futuras o catálogos inválidos', async () => {
    await expect(
      manejador.crear(declaracion, { ...cuerpo, parentescoRelacionesId: 19 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...cuerpo, ambitoSectorId: 2 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...cuerpo, fechaIngreso: '2999-01-01' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    catalogos.nivel.count.mockResolvedValue(0);
    await expect(manejador.crear(declaracion, cuerpo)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(modelo.create).not.toHaveBeenCalled();
    expect(actividad.create).not.toHaveBeenCalled();
  });

  it('editar una fila enviada la pasa a MODIFICAR y modifica su actividad', async () => {
    const f = fila({ enviado: true });
    const a = { enviado: true, tipoOperacionId: 3, update: jest.fn() };
    modelo.findOne.mockResolvedValue(f);
    actividad.findOne.mockResolvedValue(a);
    await manejador.actualizar(declaracion, 4, cuerpo);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
    expect(a.update).toHaveBeenCalledWith(
      expect.objectContaining({
        tipoOperacionId: TIPO_OPERACION.MODIFICAR,
        cargoComision: 'ANALISTA',
      }),
    );
  });

  it('editar sin actividad previa la crea', async () => {
    modelo.findOne.mockResolvedValue(fila());
    actividad.findOne.mockResolvedValue(null);
    await manejador.actualizar(declaracion, 4, cuerpo);
    expect(actividad.create).toHaveBeenCalledWith(
      expect.objectContaining({
        experienciableId: 4,
        experienciableType: EXPERIENCIABLE_INTERES,
      }),
    );
  });

  it('busca el registro filtrando por la declaración (sin IDOR)', async () => {
    modelo.findOne.mockResolvedValue(null);
    await expect(
      manejador.actualizar(declaracion, 77, cuerpo),
    ).rejects.toBeInstanceOf(NotFoundException);
    const where = argumentoLlamada(modelo.findOne, 0).where;
    expect(where).toMatchObject({ id: 77, declaracionId: 9 });
    expect(where[Op.or]).toBeDefined();
    expect(actividad.create).not.toHaveBeenCalled();
  });

  it('baja: enviada exige motivo; no enviada se borra', async () => {
    const enviada = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(enviada);
    await expect(manejador.baja(declaracion, 4)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await manejador.baja(declaracion, 4, { motivoBajaId: 2 });
    expect(enviada.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajasId: 2,
      motivoBaja: null,
    });
    const libre = fila();
    modelo.findOne.mockResolvedValue(libre);
    await manejador.baja(declaracion, 4);
    expect(libre.destroy).toHaveBeenCalled();
  });

  it('obtener une a cada registro los datos de su actividad laboral', async () => {
    modelo.findAll.mockResolvedValue([
      { id: 4, enviado: false, tipoOperacionId: 1, nombre: 'CARLOS' },
    ]);
    actividad.findAll.mockResolvedValue([
      { experienciableId: 4, entePublico: 'SEFIN', cargoComision: 'ANALISTA' },
    ]);
    for (const c of Object.values(catalogos)) c.findAll.mockResolvedValue([]);
    const datos = await manejador.obtener(declaracion);
    expect(datos.registros[0]).toMatchObject({
      id: 4,
      nombreCompleto: 'CARLOS',
      entePublico: 'SEFIN',
      cargoComision: 'ANALISTA',
    });
    expect(datos.catalogos.motivosBaja).toEqual([]);
  });
});
