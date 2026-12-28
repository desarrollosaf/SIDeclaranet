import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { DependientesManejador } from './dependientes.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const base = {
  nombre: 'luis',
  primerApellido: 'pérez',
  fechaNacimiento: '2015-02-10',
  relacionTransmisorId: 9,
  lugarUbicacionId: 2,
  respuestaId: 1,
  ambitoSectorId: 4,
};

const mock = () => ({
  findAll: jest.fn(),
  findOne: jest.fn(),
  count: jest.fn(),
  create: jest.fn(),
  destroy: jest.fn(),
});

describe('DependientesManejador', () => {
  const modelo = mock();
  const motivoBaja = mock();
  const domicilioModel = mock();
  const laboralModel = mock();
  const catalogo = mock();
  const entidadModel = mock();
  const municipioModel = mock();
  let manejador: DependientesManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new DependientesManejador(
      modelo as never,
      motivoBaja as never,
      domicilioModel as never,
      laboralModel as never,
      catalogo as never, // parentesco
      catalogo as never, // extranjero
      catalogo as never, // respuesta
      catalogo as never, // lugar
      entidadModel as never,
      municipioModel as never,
      catalogo as never, // ámbito sector
      catalogo as never, // régimen
      catalogo as never, // sector
      catalogo as never, // nivel
      catalogo as never, // ámbito público
    );
    catalogo.count.mockResolvedValue(1);
    motivoBaja.count.mockResolvedValue(1);
    entidadModel.count.mockResolvedValue(1);
    municipioModel.count.mockResolvedValue(1);
    modelo.create.mockResolvedValue({ id: 3 });
    domicilioModel.findOne.mockResolvedValue(null);
    laboralModel.findOne.mockResolvedValue(null);
  });

  it('alta con AGREGAR y fila laboral "ninguno"; sin CURP si es extranjero', async () => {
    await manejador.crear(declaracion, base);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        nombre: 'LUIS',
        declaracionId: 9,
        curp: null,
        lugarResidenciaId: null,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      }),
    );
    expect(laboralModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        experienciableType: 'App\\DependienteEconomico',
        experienciableId: 3,
        ambitoSectorId: 4,
        entePublico: null,
        nombreEmpresa: null,
      }),
    );
    expect(domicilioModel.create).not.toHaveBeenCalled();
  });

  it('actividad pública: exige los campos públicos y limpia los privados', async () => {
    await expect(
      manejador.crear(declaracion, { ...base, ambitoSectorId: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      ...base,
      ambitoSectorId: 1,
      nivelOrdenGobiernoId: 1,
      ambitoPublicoId: 1,
      entePublico: 'sep',
      areaAdscripcion: 'área',
      cargoComision: 'jefe',
      funcionPricipal: 'dirigir',
      salarioMensualNeto: 15000,
      fechaIngreso: '2020-01-01',
    });
    expect(laboralModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        entePublico: 'SEP',
        salarioMensualNeto: 15000,
        regimenFiscalId: null,
        proveedorGobierno: null,
      }),
    );
  });

  it('actividad privada guarda proveedor 1 = sí y RFC del empleador', async () => {
    await manejador.crear(declaracion, {
      ...base,
      ambitoSectorId: 2,
      regimenFiscalId: 2,
      nombreEmpresa: 'acme',
      empleadorRfc: 'acm010101ab1',
      puesto: 'gerente',
      sectorId: 1,
      salarioMensualNeto: 100,
      fechaIngreso: '2020-01-01',
      proveedorGobiernoId: 1,
    });
    expect(laboralModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        rfc: 'ACM010101AB1',
        proveedorGobierno: 1,
        sector: null,
        entePublico: null,
      }),
    );
  });

  it('proveedor «no» se guarda como 2, como la captura del sistema viejo', async () => {
    await manejador.crear(declaracion, {
      ...base,
      ambitoSectorId: 2,
      regimenFiscalId: 2,
      nombreEmpresa: 'acme',
      empleadorRfc: 'acm010101ab1',
      puesto: 'gerente',
      sectorId: 1,
      salarioMensualNeto: 100,
      fechaIngreso: '2020-01-01',
      proveedorGobiernoId: 2,
    });
    expect(laboralModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ proveedorGobierno: 2 }),
    );
  });

  it.each([
    [1, 1],
    ['1', 1],
    [true, 1],
    [2, 2],
    [0, 2],
    [false, 2],
    [null, null],
  ])('al leer proveedor_gobierno %p responde %p', async (columna, id) => {
    catalogo.findAll.mockResolvedValue([]);
    motivoBaja.findAll.mockResolvedValue([]);
    entidadModel.findAll.mockResolvedValue([]);
    modelo.findAll.mockResolvedValue([{ id: 3 }]);
    domicilioModel.findAll.mockResolvedValue([]);
    laboralModel.findAll.mockResolvedValue([
      { experienciableId: 3, proveedorGobierno: columna },
    ]);
    const datos = await manejador.obtener(declaracion);
    expect(datos.registros[0]['proveedorGobiernoId']).toBe(id);
  });

  it('no habita con el declarante: domicilio en México en domicilios polimórficos', async () => {
    await manejador.crear(declaracion, {
      ...base,
      respuestaId: 2,
      lugarResidenciaId: 1,
      calle: 'juárez',
      numExt: '5',
      entidadId: 15,
      municipioId: 106,
      colonia: 'centro',
      codigoPostal: '50000',
    });
    expect(domicilioModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        domiciliableType: 'App\\DependienteEconomico',
        domiciliableId: 3,
        calle: 'JUÁREZ',
        entidadId: 15,
      }),
    );
  });

  it('parentesco "otro" (20 en relacion_transmisores) exige especificar; si no es otro se limpia', async () => {
    await expect(
      manejador.crear(declaracion, { ...base, relacionTransmisorId: 20 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      ...base,
      relacionTransmisorId: 20,
      relacionTransmisor: 'EXESPOSA',
    });
    expect(modelo.create).toHaveBeenLastCalledWith(
      expect.objectContaining({
        relacionTransmisorId: 20,
        relacionTransmisor: 'EXESPOSA',
      }),
    );
    await manejador.crear(declaracion, {
      ...base,
      relacionTransmisorId: 9,
      relacionTransmisor: 'x',
    });
    expect(modelo.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ relacionTransmisor: null }),
    );
  });

  it('editar un dependiente enviado lo pasa a MODIFICAR y filtra por la declaración', async () => {
    const f = { id: 3, enviado: true, tipoOperacionId: 3, update: jest.fn() };
    modelo.findOne.mockResolvedValue(f);
    await manejador.actualizar(declaracion, 3, base);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
    expect(argumentoLlamada(modelo.findOne, 0).where).toMatchObject({
      id: 3,
      declaracionId: 9,
    });
  });

  it('404 al editar un id de otra declaración', async () => {
    modelo.findOne.mockResolvedValue(null);
    await expect(
      manejador.actualizar(declaracion, 77, base),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('baja: enviado con motivo / no enviado borra', async () => {
    const enviado = { enviado: true, update: jest.fn(), destroy: jest.fn() };
    modelo.findOne.mockResolvedValue(enviado);
    await manejador.baja(declaracion, 3, { motivoBajaId: 1 });
    expect(enviado.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajasId: 1,
      motivoBaja: null,
    });
    await expect(manejador.baja(declaracion, 3, {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
    const libre = { enviado: false, update: jest.fn(), destroy: jest.fn() };
    modelo.findOne.mockResolvedValue(libre);
    await manejador.baja(declaracion, 3);
    expect(libre.destroy).toHaveBeenCalled();
  });

  it('tieneDatos ignora los registros en baja', async () => {
    modelo.count.mockResolvedValue(1);
    expect(await manejador.tieneDatos(declaracion)).toBe(true);
    expect(argumentoLlamada(modelo.count, 0).where[Op.or]).toBeDefined();
  });

  it('baja no enviada: borra también su domicilio y su dato laboral', async () => {
    const fila = { id: 3, enviado: 0, destroy: jest.fn(), update: jest.fn() };
    modelo.findOne.mockResolvedValue(fila);
    await manejador.baja(declaracion, 3);
    expect(fila.destroy).toHaveBeenCalled();
    expect(domicilioModel.destroy).toHaveBeenCalledWith({
      where: {
        domiciliableType: 'App\\DependienteEconomico',
        domiciliableId: 3,
      },
    });
    expect(laboralModel.destroy).toHaveBeenCalledWith({
      where: {
        experienciableType: 'App\\DependienteEconomico',
        experienciableId: 3,
      },
    });
  });

  it('baja enviada: pasa a BAJA y conserva domicilio y dato laboral', async () => {
    const fila = { id: 3, enviado: 1, destroy: jest.fn(), update: jest.fn() };
    modelo.findOne.mockResolvedValue(fila);
    await manejador.baja(declaracion, 3, { motivoBajaId: 2 });
    expect(fila.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.BAJA }),
    );
    expect(fila.destroy).not.toHaveBeenCalled();
    expect(domicilioModel.destroy).not.toHaveBeenCalled();
    expect(laboralModel.destroy).not.toHaveBeenCalled();
  });
});
