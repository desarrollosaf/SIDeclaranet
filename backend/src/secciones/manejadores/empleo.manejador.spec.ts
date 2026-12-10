import { BadRequestException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_MOVIMIENTO, TIPO_OPERACION } from '../../declaracion/constantes';
import { EmpleoManejador } from './empleo.manejador';
import { argumentoLlamada } from './prueba-utils';

const inicial = {
  id: 9,
  tipoMovimientoId: TIPO_MOVIMIENTO.INICIAL,
  servidorPublicoId: 3,
} as never;
const modificacion = {
  id: 9,
  tipoMovimientoId: TIPO_MOVIMIENTO.MODIFICACION,
  servidorPublicoId: 3,
} as never;
const base = {
  funcionPrincipal: 'desarrollo',
  telefonoOficina: '7221234567',
  extension: '1234',
  calle: 'independencia',
  numeroExterior: '10',
  numeroInterior: null,
  entidadId: 15,
  municipioId: 106,
  colonia: 'centro',
  codigoPostal: '50000',
  aclaraciones: null,
};
const otro = {
  otroNivelGobiernoId: 1,
  otroAmbitoPublicoId: 1,
  otroEntePublico: 'sct',
  otroAreaAdscripcion: 'sistemas',
  otroCargoComision: 'analista',
  otroHonorariosId: 2,
  otroNivel: null,
  otroFechaIngreso: '2020-01-10',
  otroFuncionPrincipal: 'apoyo',
  otroTelefonoOficina: '5512345678',
  otroExtension: '4321',
  otroCalle: 'reforma',
  otroNumExt: '5',
  otroNumInt: null,
  otroEntidadId: 9,
  otroMunicipioId: 7,
  otroColonia: 'roma',
  otroCodigoPostal: '06000',
};

describe('EmpleoManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const experiencia = { findOne: jest.fn(), create: jest.fn() };
  const domicilio = { findOne: jest.fn(), create: jest.fn() };
  const catalogo = () => ({
    findAll: jest.fn(),
    count: jest.fn(),
    findByPk: jest.fn(),
  });
  const entidad = catalogo();
  const municipio = catalogo();
  const respuesta = catalogo();
  const nivel = catalogo();
  const ambito = catalogo();
  const servidor = { findByPk: jest.fn(), sequelize: { query: jest.fn() } };
  let manejador: EmpleoManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new EmpleoManejador(
      modelo as never,
      experiencia as never,
      domicilio as never,
      entidad as never,
      municipio as never,
      respuesta as never,
      nivel as never,
      ambito as never,
      servidor as never,
    );
    for (const c of [entidad, municipio, respuesta, nivel, ambito]) {
      c.count.mockResolvedValue(1);
    }
  });

  const filaEmpleo = (extra = {}) => ({
    id: 4,
    enviado: false,
    tipoOperacionId: TIPO_OPERACION.AGREGAR,
    respuestaId: 2,
    update: jest.fn(),
    ...extra,
  });

  it('inicial: crea con AGREGAR, respuesta NO y sin otro empleo', async () => {
    modelo.findOne.mockResolvedValue(null);
    await manejador.guardar(inicial, { ...base, respuestaId: null });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        declaracionId: 9,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        respuestaId: 2,
        funcionPrincipal: 'DESARROLLO',
        entidadFederativaId: 15,
        coloniaLocalidad: 'CENTRO',
      }),
    );
    expect(experiencia.create).not.toHaveBeenCalled();
  });

  it('fuera de la inicial la respuesta es obligatoria', async () => {
    await expect(
      manejador.guardar(modificacion, { ...base, respuestaId: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('respuesta SÍ: crea la experiencia del otro empleo y su domicilio', async () => {
    modelo.findOne.mockResolvedValue(null);
    modelo.create.mockImplementation(() => {
      modelo.findOne.mockResolvedValue(filaEmpleo({ respuestaId: 1 }));
      return Promise.resolve();
    });
    experiencia.findOne.mockResolvedValue(null);
    experiencia.create.mockResolvedValue({ id: 70 });
    await manejador.guardar(modificacion, { ...base, respuestaId: 1, ...otro });
    expect(experiencia.create).toHaveBeenCalledWith(
      expect.objectContaining({
        experienciableId: 4,
        experienciableType: 'App\\DatoEmpleoDeclarante',
        ambitoSectorId: 1,
        entePublico: 'SCT',
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      }),
    );
    expect(domicilio.create).toHaveBeenCalledWith(
      expect.objectContaining({
        domiciliableId: 70,
        domiciliableType: 'App\\ExperienciaLaboral',
        calle: 'REFORMA',
        municipioId: 7,
      }),
    );
  });

  it('respuesta SÍ exige todos los datos del otro empleo', async () => {
    for (const quitar of [
      'otroEntePublico',
      'otroCalle',
      'otroExtension',
      'otroFechaIngreso',
    ]) {
      await expect(
        manejador.guardar(modificacion, {
          ...base,
          respuestaId: 1,
          ...otro,
          [quitar]: null,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('respuesta NO: quita el otro empleo (borrado lógico si no se envió, baja si ya se envió)', async () => {
    modelo.findOne.mockResolvedValue(filaEmpleo());
    const exp = {
      id: 70,
      enviado: false,
      update: jest.fn(),
      destroy: jest.fn(),
    };
    const dom = { destroy: jest.fn() };
    experiencia.findOne.mockResolvedValue(exp);
    domicilio.findOne.mockResolvedValue(dom);
    await manejador.guardar(modificacion, { ...base, respuestaId: 2 });
    expect(dom.destroy).toHaveBeenCalled();
    expect(exp.destroy).toHaveBeenCalled();

    const enviada = {
      id: 71,
      enviado: true,
      update: jest.fn(),
      destroy: jest.fn(),
    };
    experiencia.findOne.mockResolvedValue(enviada);
    await manejador.guardar(modificacion, { ...base, respuestaId: 2 });
    expect(enviada.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
    });
    expect(enviada.destroy).not.toHaveBeenCalled();
  });

  it('actualizar una fila enviada la pasa a MODIFICAR', async () => {
    const f = filaEmpleo({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    experiencia.findOne.mockResolvedValue(null);
    await manejador.guardar(modificacion, { ...base, respuestaId: 2 });
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
  });

  it('400 si el municipio no pertenece a la entidad o los formatos son inválidos', async () => {
    municipio.count.mockResolvedValue(0);
    await expect(manejador.guardar(inicial, base)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(municipio.count).toHaveBeenCalledWith({
      where: { entidadId: 15, id: 106 },
    });
    municipio.count.mockResolvedValue(1);
    for (const mala of [
      { telefonoOficina: '123' },
      { extension: '1234567' },
      { codigoPostal: '1234' },
      { funcionPrincipal: null },
      { hack: 1 },
    ]) {
      await expect(
        manejador.guardar(inicial, { ...base, ...mala }),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
  });

  it('tieneDatos: modificación exige la respuesta; siempre filtra por la declaración', async () => {
    modelo.findOne.mockResolvedValue(null);
    expect(await manejador.tieneDatos(inicial)).toBe(false);
    modelo.findOne.mockResolvedValue(filaEmpleo({ respuestaId: null }));
    expect(await manejador.tieneDatos(modificacion)).toBe(false);
    expect(await manejador.tieneDatos(inicial)).toBe(true);
    modelo.findOne.mockResolvedValue(filaEmpleo({ respuestaId: 2 }));
    expect(await manejador.tieneDatos(modificacion)).toBe(true);
    const where = argumentoLlamada(modelo.findOne, 0).where;
    expect(where).toMatchObject({ declaracionId: 9 });
    expect(where[Op.or]).toBeDefined();
  });

  it('obtener trae el otro empleo, su domicilio y los fijos de solo lectura', async () => {
    modelo.findAll.mockResolvedValue([
      filaEmpleo({ respuestaId: 1, entidadFederativaId: 15 }),
    ]);
    experiencia.findOne.mockResolvedValue({
      id: 70,
      entePublico: 'SCT',
      fechaIngreso: '2020-01-10',
    });
    domicilio.findOne.mockResolvedValue({ calle: 'REFORMA', entidadId: 9 });
    for (const c of [entidad, municipio, respuesta, nivel, ambito]) {
      c.findAll.mockResolvedValue([]);
    }
    nivel.findByPk.mockResolvedValue({ valor: 'ESTATAL' });
    ambito.findByPk.mockResolvedValue({ valor: 'LEGISLATIVO' });
    servidor.findByPk.mockResolvedValue({ tipoDependencia: 8 });
    servidor.sequelize.query.mockResolvedValue([
      { cargo: 'ANALISTA', honorarios: 1 },
    ]);
    const datos = await manejador.obtener({
      id: 9,
      servidorPublicoId: 3,
      nivelCargo: '25-8',
      fechaDeclaracion: '2026-05-01',
    } as never);
    expect(datos.registros[0]).toMatchObject({
      otroEntePublico: 'SCT',
      otroCalle: 'REFORMA',
    });
    expect(municipio.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ where: { entidadId: 9 } }),
    );
    expect(datos.fijos).toMatchObject({
      nivelGobierno: 'ESTATAL',
      areaAdscripcion: 'Legislatura',
      empleoCargo: 'ANALISTA',
      honorarios: 'SÍ',
      nivelEmpleo: '25-8',
      fechaMovimiento: '01-05-2026',
    });
  });
});
