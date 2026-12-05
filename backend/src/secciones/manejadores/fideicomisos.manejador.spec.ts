import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { FideicomisosManejador } from './fideicomisos.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const cuerpo = {
  tipoRelacionesId: 1,
  tipoFideicomisosId: 1,
  tipoParticipacionFideicomisosId: 1,
  tipoPersonaFideicomiso: 1,
  nombrePersonaFisica: ' ana lópez ',
  rfcPersonaFisica: 'lopa800101abc',
  tipoPersonaFideicomitente: 2,
  nombreFideicomitenteMoral: 'mae sa de cv',
  rfcFideicomitenteMoral: 'mae010101ab1',
  tipoPersonaFiduciario: 1,
  nombreFiduciarioFisica: 'luis ruiz',
  rfcFiduciarioFisica: 'ruil800101abc',
  tipoPersonaFideicomisario: 2,
  nombreFideicomisarioMoral: 'otra sa',
  rfcFideicomisarioMoral: 'ots010101ab1',
  sectoresId: 3,
  lugaresUbicacionId: 1,
  entidadesId: 15,
};

describe('FideicomisosManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const catalogo = () => ({ findAll: jest.fn(), count: jest.fn() });
  const catalogos = {
    motivoBaja: catalogo(),
    relacion: catalogo(),
    tipoFideicomiso: catalogo(),
    tipoParticipacion: catalogo(),
    regimen: catalogo(),
    sector: catalogo(),
    lugar: catalogo(),
    entidad: catalogo(),
  };
  let manejador: FideicomisosManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new FideicomisosManejador(
      modelo as never,
      catalogos.motivoBaja as never,
      catalogos.relacion as never,
      catalogos.tipoFideicomiso as never,
      catalogos.tipoParticipacion as never,
      catalogos.regimen as never,
      catalogos.sector as never,
      catalogos.lugar as never,
      catalogos.entidad as never,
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

  it('crea con AGREGAR y limpia lo que no corresponde a persona física o moral de cada parte', async () => {
    await manejador.crear(declaracion, cuerpo);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        declaracionId: 9,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        nombrePersonaFisica: 'ANA LÓPEZ',
        rfcPersonaFisica: 'LOPA800101ABC',
        nombrePersonaMoral: null,
        rfcPersonaMoral: null,
        nombreFideicomitenteMoral: 'MAE SA DE CV',
        nombreFideicomitenteFisica: null,
        nombreFiduciarioFisica: 'LUIS RUIZ',
        nombreFiduciarioMoral: null,
        nombreFideicomisarioMoral: 'OTRA SA',
        rfcFideicomisarioFisica: null,
        especifiqueSector: null,
        entidadesId: 15,
        pais: null,
      }),
    );
  });

  it('cada parte exige sus datos según sea persona física o moral', async () => {
    await expect(
      manejador.crear(declaracion, { ...cuerpo, tipoPersonaFiduciario: 2 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, {
        ...cuerpo,
        rfcFideicomitenteMoral: 'ABC',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('en el extranjero pide país y limpia la entidad', async () => {
    await expect(
      manejador.crear(declaracion, { ...cuerpo, lugaresUbicacionId: 2 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      ...cuerpo,
      lugaresUbicacionId: 2,
      pais: 'canadá',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({ entidadesId: null, pais: 'CANADÁ' }),
    );
  });

  it('sector «otro» exige especificar', async () => {
    await expect(
      manejador.crear(declaracion, { ...cuerpo, sectoresId: 17 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      ...cuerpo,
      sectoresId: 17,
      especifiqueSector: 'petrolero',
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({ especifiqueSector: 'PETROLERO' }),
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

  it('baja de fila enviada con motivo y de no enviada con borrado lógico', async () => {
    const enviada = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(enviada);
    await expect(manejador.baja(declaracion, 4)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await manejador.baja(declaracion, 4, { motivoBajaId: 1 });
    expect(enviada.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajasId: 1,
      motivoBaja: null,
    });
    const libre = fila();
    modelo.findOne.mockResolvedValue(libre);
    await manejador.baja(declaracion, 4);
    expect(libre.destroy).toHaveBeenCalled();
  });

  it('busca el registro filtrando por la declaración (sin IDOR)', async () => {
    modelo.findOne.mockResolvedValue(null);
    await expect(
      manejador.actualizar(declaracion, 77, cuerpo),
    ).rejects.toBeInstanceOf(NotFoundException);
    const where = argumentoLlamada(modelo.findOne, 0).where;
    expect(where).toMatchObject({ id: 77, declaracionId: 9 });
    expect(where[Op.or]).toBeDefined();
  });

  it('400 si un catálogo no existe o el cuerpo trae campos desconocidos', async () => {
    catalogos.tipoFideicomiso.count.mockResolvedValue(0);
    await expect(manejador.crear(declaracion, cuerpo)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    catalogos.tipoFideicomiso.count.mockResolvedValue(1);
    await expect(
      manejador.crear(declaracion, { ...cuerpo, hack: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });
});
