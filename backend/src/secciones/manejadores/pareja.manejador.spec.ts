import { BadRequestException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { ParejaManejador } from './pareja.manejador';
import { ParejaEmpleosManejador } from './pareja-empleos.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const cuerpoBase = {
  nombre: ' ana ',
  primerApellido: 'lópez',
  fechaNacimiento: '1990-05-20',
  rfcPareja: 'lopa900520ab1',
  relacionId: 1,
  ciudadanoId: 1,
  curp: 'LOPA900520MMCPNN09',
  respuestaDependienteId: 2,
  respuestaDomicilioId: 1,
};
const cuerpoMx = {
  ...cuerpoBase,
  respuestaDomicilioId: 2,
  lugarResideId: 1,
  calle: 'reforma',
  numExt: '10',
  entidadId: 15,
  municipioId: 106,
  colonia: 'centro',
  codigoPostal: '50000',
};

const mock = () => ({
  findAll: jest.fn(),
  findOne: jest.fn(),
  count: jest.fn(),
  create: jest.fn(),
});

describe('ParejaManejador', () => {
  const modelo = mock();
  const domicilioModel = mock();
  const empleoModel = mock();
  const catalogo = mock();
  const entidadModel = mock();
  const municipioModel = mock();
  let manejador: ParejaManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new ParejaManejador(
      modelo as never,
      domicilioModel as never,
      empleoModel as never,
      catalogo as never,
      catalogo as never,
      catalogo as never,
      catalogo as never,
      entidadModel as never,
      municipioModel as never,
    );
    catalogo.count.mockResolvedValue(1);
    entidadModel.count.mockResolvedValue(1);
    municipioModel.count.mockResolvedValue(1);
    modelo.create.mockResolvedValue({ id: 5 });
    domicilioModel.findOne.mockResolvedValue(null);
  });

  it('crea con AGREGAR, filtrada por la declaración y en mayúsculas', async () => {
    modelo.findOne.mockResolvedValue(null);
    await manejador.guardar(declaracion, cuerpoBase);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        nombre: 'ANA',
        primerApellido: 'LÓPEZ',
        rfcPareja: 'LOPA900520AB1',
        declaracionId: 9,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      }),
    );
    // Habita con el declarante: no hay domicilio ni lugar de residencia.
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({ lugarResideId: null }),
    );
    expect(domicilioModel.create).not.toHaveBeenCalled();
  });

  it('una pareja enviada pasa a MODIFICAR al guardar', async () => {
    const f = { id: 5, enviado: true, tipoOperacionId: 3, update: jest.fn() };
    modelo.findOne.mockResolvedValue(f);
    await manejador.guardar(declaracion, cuerpoBase);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
  });

  it('guarda el domicilio en México (polimórfico) cuando no habita con el declarante', async () => {
    modelo.findOne.mockResolvedValue(null);
    await manejador.guardar(declaracion, cuerpoMx);
    expect(domicilioModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        domiciliableType: 'App\\DatosPareja',
        domiciliableId: 5,
        calle: 'REFORMA',
        entidadId: 15,
        municipioId: 106,
        pais: null,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      }),
    );
  });

  it('domicilio en el extranjero: país y estado como texto, sin entidad ni municipio', async () => {
    modelo.findOne.mockResolvedValue(null);
    await manejador.guardar(declaracion, {
      ...cuerpoBase,
      respuestaDomicilioId: 2,
      lugarResideId: 2,
      extCalle: 'main st',
      extNumExt: '1',
      extPais: 'usa',
      extEstado: 'texas',
      extCiudad: 'austin',
      extCodigoPostal: '73301',
    });
    expect(domicilioModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        calle: 'MAIN ST',
        pais: 'USA',
        entidad: 'TEXAS',
        colonia: 'AUSTIN',
        entidadId: null,
        municipioId: null,
      }),
    );
  });

  it('si ya habita con el declarante borra el domicilio existente', async () => {
    const d = { enviado: false, destroy: jest.fn() };
    domicilioModel.findOne.mockResolvedValue(d);
    modelo.findOne.mockResolvedValue({
      id: 5,
      enviado: false,
      update: jest.fn(),
    });
    await manejador.guardar(declaracion, cuerpoBase);
    expect(d.destroy).toHaveBeenCalledWith({ force: true });
  });

  it('CURP solo si es mexicano; extranjero la deja vacía', async () => {
    modelo.findOne.mockResolvedValue(null);
    await manejador.guardar(declaracion, {
      ...cuerpoBase,
      ciudadanoId: 2,
      curp: null,
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({ curp: null }),
    );
    await expect(
      manejador.guardar(declaracion, { ...cuerpoBase, curp: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('400 con datos faltantes, fecha futura o campos desconocidos', async () => {
    await expect(
      manejador.guardar(declaracion, { nombre: 'x' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.guardar(declaracion, {
        ...cuerpoBase,
        fechaNacimiento: '2999-01-01',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.guardar(declaracion, { ...cuerpoBase, hack: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    // Si no habita con el declarante, el lugar y el domicilio son obligatorios.
    await expect(
      manejador.guardar(declaracion, {
        ...cuerpoBase,
        respuestaDomicilioId: 2,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('400 si el municipio no es de la entidad', async () => {
    municipioModel.count.mockResolvedValue(0);
    await expect(
      manejador.guardar(declaracion, cuerpoMx),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(municipioModel.count).toHaveBeenCalledWith({
      where: { entidadId: 15, id: 106 },
    });
  });

  it('obtener NO crea nada (el viejo creaba una pareja vacía al visitar)', async () => {
    modelo.findAll.mockResolvedValue([]);
    catalogo.findAll.mockResolvedValue([]);
    entidadModel.findAll.mockResolvedValue([]);
    const datos = await manejador.obtener(declaracion);
    expect(datos.registros).toEqual([]);
    expect(modelo.create).not.toHaveBeenCalled();
    expect(argumentoLlamada(modelo.findAll, 0).where).toMatchObject({
      declaracionId: 9,
    });
  });

  it('tieneDatos exige nombre y primer apellido no vacíos', async () => {
    modelo.count.mockResolvedValue(0);
    expect(await manejador.tieneDatos(declaracion)).toBe(false);
    const where = argumentoLlamada(modelo.count, 0).where;
    expect(where.declaracionId).toBe(9);
    expect(where.nombre).toEqual({
      [Op.and]: [{ [Op.ne]: null }, { [Op.ne]: '' }],
    });
    expect(where.primerApellido).toBeDefined();
    expect(where[Op.or]).toBeDefined();
  });

  describe('darDeBaja', () => {
    it('pareja no enviada: se borra con su domicilio y empleos', async () => {
      const pareja = {
        id: 5,
        enviado: false,
        destroy: jest.fn(),
        update: jest.fn(),
      };
      const empleo = { enviado: false, destroy: jest.fn(), update: jest.fn() };
      const dom = { destroy: jest.fn() };
      modelo.findAll.mockResolvedValue([pareja]);
      empleoModel.findAll.mockResolvedValue([empleo]);
      domicilioModel.findOne.mockResolvedValue(dom);
      await manejador.darDeBaja({ id: 9 });
      expect(pareja.destroy).toHaveBeenCalled();
      expect(empleo.destroy).toHaveBeenCalled();
      expect(dom.destroy).toHaveBeenCalled();
      expect(argumentoLlamada(empleoModel.findAll, 0).where).toMatchObject({
        experienciableId: 5,
        experienciableType: 'App\\DatosPareja',
      });
    });

    it('pareja enviada: queda en BAJA (y sus empleos enviados también)', async () => {
      const pareja = {
        id: 5,
        enviado: true,
        destroy: jest.fn(),
        update: jest.fn(),
      };
      const empleo = { enviado: true, destroy: jest.fn(), update: jest.fn() };
      modelo.findAll.mockResolvedValue([pareja]);
      empleoModel.findAll.mockResolvedValue([empleo]);
      await manejador.darDeBaja({ id: 9 });
      expect(pareja.update).toHaveBeenCalledWith({
        tipoOperacionId: TIPO_OPERACION.BAJA,
      });
      expect(empleo.update).toHaveBeenCalledWith({
        tipoOperacionId: TIPO_OPERACION.BAJA,
      });
      expect(pareja.destroy).not.toHaveBeenCalled();
    });
  });
});

describe('ParejaEmpleosManejador', () => {
  const modelo = mock();
  const motivoBaja = mock();
  const catalogo = mock();
  let manejador: ParejaEmpleosManejador;
  const publico = {
    ambitoSectorId: 1,
    entePublico: 'sep',
    areaAdscripcion: 'dirección',
    cargoComision: 'analista',
    funcionPricipal: 'revisar',
    salarioMensualNeto: '12000',
    fechaIngreso: '2020-01-15',
  };
  const privado = {
    ambitoSectorId: 2,
    regimenFiscalId: 2,
    nombreEmpresa: 'acme sa',
    puesto: 'gerente',
    rfc: 'acm010101ab1',
    sectorId: 17,
    especifiqueOtroSector: 'petrolero',
    salarioMensualNeto: 20000,
    fechaIngreso: '2019-03-01',
    respuestaProveedorId: 2,
  };

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new ParejaEmpleosManejador(
      modelo as never,
      motivoBaja as never,
      catalogo as never,
      catalogo as never,
      catalogo as never,
      catalogo as never,
    );
    catalogo.count.mockResolvedValue(1);
    motivoBaja.count.mockResolvedValue(1);
  });

  it('crea un empleo público ligado a la pareja y limpia los campos privados', async () => {
    await manejador.crearSub(declaracion, 5, publico);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        experienciableId: 5,
        experienciableType: 'App\\DatosPareja',
        entePublico: 'SEP',
        salarioMensualNeto: 12000,
        nombreEmpresa: null,
        regimenFiscalId: null,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      }),
    );
  });

  it('empleo privado: RFC de persona moral y "otro" sector con su texto', async () => {
    await manejador.crearSub(declaracion, 5, privado);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        nombreEmpresa: 'ACME SA',
        rfc: 'ACM010101AB1',
        especifiqueOtroSector: 'PETROLERO',
        entePublico: null,
      }),
    );
  });

  it('400: ámbito "ninguno", RFC moral de 13 o campos faltantes', async () => {
    await expect(
      manejador.crearSub(declaracion, 5, { ...publico, ambitoSectorId: 4 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crearSub(declaracion, 5, { ...privado, rfc: 'ACME010101AB1' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crearSub(declaracion, 5, { ambitoSectorId: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('baja de empleo enviado: BAJA con motivo en motivo_baja_id', async () => {
    const f = { enviado: true, update: jest.fn(), destroy: jest.fn() };
    modelo.findOne.mockResolvedValue(f);
    await manejador.bajaSub(declaracion, 5, 8, { motivoBajaId: 1 });
    expect(f.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajaId: 1,
      motivoBaja: null,
    });
    expect(argumentoLlamada(modelo.findOne, 0).where).toMatchObject({
      id: 8,
      experienciableId: 5,
      experienciableType: 'App\\DatosPareja',
    });
  });

  it('editar un empleo enviado lo pasa a MODIFICAR', async () => {
    const f = { enviado: true, tipoOperacionId: 3, update: jest.fn() };
    modelo.findOne.mockResolvedValue(f);
    await manejador.actualizarSub(declaracion, 5, 8, publico);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
  });
});
