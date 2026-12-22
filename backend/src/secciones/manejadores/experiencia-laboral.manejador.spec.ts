import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { ExperienciaLaboralManejador } from './experiencia-laboral.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const comun = {
  funcionPrincipal: 'desarrollo',
  fechaIngreso: '2015-01-10',
  fechaEgreso: '2018-03-20',
  lugaresUbicacionId: 1,
  observaciones: null,
};
const publico = {
  ...comun,
  ambitoSectorId: 1,
  nivelOrdenGobiernoId: 2,
  ambitoPublicoId: 2,
  entePublico: 'legislatura',
  areaAdscripcion: 'sistemas',
  cargoComision: 'analista',
};
const privado = {
  ...comun,
  ambitoSectorId: 2,
  regimenFiscalId: 2,
  nombreEmpresa: 'acme sa',
  rfc: 'acm010101ab1',
  area: 'ventas',
  puesto: 'gerente',
  sectorId: 17,
  especifiqueOtroSector: 'petrolero',
};

describe('ExperienciaLaboralManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const catalogo = () => ({ findAll: jest.fn(), count: jest.fn() });
  const motivo = catalogo();
  const ambito = catalogo();
  const regimen = catalogo();
  const nivel = catalogo();
  const ambitoPublico = catalogo();
  const sector = catalogo();
  const lugar = catalogo();
  let manejador: ExperienciaLaboralManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new ExperienciaLaboralManejador(
      modelo as never,
      motivo as never,
      ambito as never,
      regimen as never,
      nivel as never,
      ambitoPublico as never,
      sector as never,
      lugar as never,
    );
    for (const c of [
      motivo,
      ambito,
      regimen,
      nivel,
      ambitoPublico,
      sector,
      lugar,
    ]) {
      c.count.mockResolvedValue(1);
    }
  });

  it('público: crea con AGREGAR y limpia los campos del sector privado', async () => {
    await manejador.crear(declaracion, {
      ...publico,
      nombreEmpresa: 'sobra',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        experienciableId: 9,
        experienciableType: 'App\\Declaracion',
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        entePublico: 'LEGISLATURA',
        funcionPricipal: 'DESARROLLO',
        nombreEmpresa: null,
        rfc: null,
        sectorId: null,
      }),
    );
  });

  it('privado: limpia los campos públicos y respeta "otro sector"', async () => {
    await manejador.crear(declaracion, privado);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        nombreEmpresa: 'ACME SA',
        rfc: 'ACM010101AB1',
        especifiqueOtroSector: 'PETROLERO',
        entePublico: null,
        nivelOrdenGobiernoId: null,
      }),
    );
    await manejador.crear(declaracion, { ...privado, sectorId: 3 });
    expect(argumentoLlamada(modelo.create, 1)).toMatchObject({
      especifiqueOtroSector: null,
    });
  });

  it('exige los campos según el ámbito', async () => {
    await expect(
      manejador.crear(declaracion, { ...publico, entePublico: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...privado, rfc: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...privado, especifiqueOtroSector: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('RFC de 10 o 13 para persona física y de 12 para moral', async () => {
    await expect(
      manejador.crear(declaracion, { ...privado, regimenFiscalId: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      ...privado,
      regimenFiscalId: 1,
      rfc: 'abcd010101ab1',
    });
    expect(modelo.create).toHaveBeenCalledTimes(1);
    // Sin homoclave (10) también vale para persona física, pero no para moral.
    await manejador.crear(declaracion, {
      ...privado,
      regimenFiscalId: 1,
      rfc: 'abcd010101',
    });
    expect(modelo.create).toHaveBeenCalledTimes(2);
    for (const rfc of ['abcd010101', 'abcd010101ab1']) {
      await expect(
        manejador.crear(declaracion, { ...privado, rfc }),
      ).rejects.toThrow('El RFC de una empresa tiene 12 caracteres');
    }
    expect(modelo.create).toHaveBeenCalledTimes(2);
  });

  it('400 con fechas futuras, egreso anterior al ingreso o ámbito inválido', async () => {
    await expect(
      manejador.crear(declaracion, { ...publico, fechaEgreso: '2999-01-01' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, {
        ...publico,
        fechaIngreso: '2019-01-01',
        fechaEgreso: '2018-01-01',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...publico, ambitoSectorId: 9 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('ámbito 4: solo pide fechas y lugar (sin función principal) y limpia lo demás', async () => {
    await manejador.crear(declaracion, {
      ...comun,
      ambitoSectorId: 4,
      funcionPrincipal: null,
      entePublico: 'sobra',
      nombreEmpresa: 'sobra',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        ambitoSectorId: 4,
        fechaIngreso: comun.fechaIngreso,
        lugaresUbicacionId: comun.lugaresUbicacionId,
        funcionPricipal: null,
        entePublico: null,
        nombreEmpresa: null,
      }),
    );
    // Sin fechas no se acepta ni con el ámbito 4.
    await expect(
      manejador.crear(declaracion, {
        ...comun,
        ambitoSectorId: 4,
        fechaIngreso: null,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('actualizar una fila enviada la pasa a MODIFICAR', async () => {
    const f = {
      id: 4,
      enviado: true,
      tipoOperacionId: TIPO_OPERACION.AGREGAR,
      update: jest.fn(),
    };
    modelo.findOne.mockResolvedValue(f);
    await manejador.actualizar(declaracion, 4, publico);
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
  });

  it('baja enviada: motivo en motivoBajaId; no enviada: borrado lógico', async () => {
    const enviada = {
      id: 4,
      enviado: true,
      update: jest.fn(),
      destroy: jest.fn(),
    };
    modelo.findOne.mockResolvedValue(enviada);
    await manejador.baja(declaracion, 4, { motivoBajaId: 4, motivoBaja: 'x' });
    expect(enviada.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajaId: 4,
      motivoBaja: 'X',
    });
    const libre = {
      id: 5,
      enviado: false,
      update: jest.fn(),
      destroy: jest.fn(),
    };
    modelo.findOne.mockResolvedValue(libre);
    await manejador.baja(declaracion, 5);
    expect(libre.destroy).toHaveBeenCalled();
  });

  it('busca siempre filtrando por la declaración (sin IDOR)', async () => {
    modelo.findOne.mockResolvedValue(null);
    await expect(
      manejador.actualizar(declaracion, 77, publico),
    ).rejects.toBeInstanceOf(NotFoundException);
    const where = argumentoLlamada(modelo.findOne, 0).where;
    expect(where).toMatchObject({
      id: 77,
      experienciableId: 9,
      experienciableType: 'App\\Declaracion',
    });
    expect(where[Op.or]).toBeDefined();
  });

  it('registro arma las columnas de la lista', async () => {
    modelo.findAll.mockResolvedValue([
      {
        id: 1,
        enviado: false,
        tipoOperacionId: 1,
        ambitoSectorId: 1,
        entePublico: 'LEGISLATURA',
        cargoComision: 'ANALISTA',
        fechaIngreso: '2015-01-10',
        fechaEgreso: '2018-03-20',
      },
    ]);
    for (const c of [
      ambito,
      regimen,
      nivel,
      ambitoPublico,
      sector,
      lugar,
      motivo,
    ]) {
      c.findAll.mockResolvedValue([]);
    }
    const datos = await manejador.obtener(declaracion);
    expect(datos.registros[0]).toMatchObject({
      nombre: 'LEGISLATURA',
      cargoPuesto: 'ANALISTA',
      periodo: '2015-01-10 - 2018-03-20',
    });
  });
});
