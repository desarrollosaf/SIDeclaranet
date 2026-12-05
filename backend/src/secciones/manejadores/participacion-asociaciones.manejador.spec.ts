import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { ParticipacionAsociacionesManejador } from './participacion-asociaciones.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const cuerpo = {
  nombre: ' ana ',
  primerApellido: 'lópez',
  fechaNacimiento: '1990-02-03',
  rfc: 'lopa900203abc',
  tipoTitularDonativoId: 2,
  institucionParticipacionId: 1,
  tipoParticipacionId: 1,
  frecuenciaAnual: '12',
  tipoOrganizacionId: 1,
  tipoColaboracionId: 1,
};

describe('ParticipacionAsociacionesManejador', () => {
  const modelo = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  };
  const catalogo = () => ({ findAll: jest.fn(), count: jest.fn() });
  const catalogos = {
    motivoBaja: catalogo(),
    titular: catalogo(),
    institucion: catalogo(),
    vinculo: catalogo(),
    organizacion: catalogo(),
    colaboracion: catalogo(),
  };
  let manejador: ParticipacionAsociacionesManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new ParticipacionAsociacionesManejador(
      modelo as never,
      catalogos.motivoBaja as never,
      catalogos.titular as never,
      catalogos.institucion as never,
      catalogos.vinculo as never,
      catalogos.organizacion as never,
      catalogos.colaboracion as never,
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

  it('crea con AGREGAR, filtro de la declaración, mayúsculas y frecuencia numérica', async () => {
    await manejador.crear(declaracion, cuerpo);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        declaracionId: 9,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        nombre: 'ANA',
        primerApellido: 'LÓPEZ',
        segundoApellido: null,
        rfc: 'LOPA900203ABC',
        frecuenciaAnual: 12,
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
    await expect(manejador.baja(declaracion, 77)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    const where = argumentoLlamada(modelo.findOne, 0).where;
    expect(where).toMatchObject({ id: 77, declaracionId: 9 });
    expect(where[Op.or]).toBeDefined();
  });

  it('400 con catálogo inexistente, RFC, frecuencia o fecha inválidos', async () => {
    catalogos.colaboracion.count.mockResolvedValue(0);
    await expect(manejador.crear(declaracion, cuerpo)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    catalogos.colaboracion.count.mockResolvedValue(1);
    for (const mal of [
      { rfc: 'ABC' },
      { frecuenciaAnual: 0 },
      { frecuenciaAnual: 10001 },
      { fechaNacimiento: '2999-01-01' },
      { fechaNacimiento: '1990-02-30' },
      { hack: 1 },
    ]) {
      await expect(
        manejador.crear(declaracion, { ...cuerpo, ...mal }),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('obtener trae el nombre completo para la lista y los catálogos', async () => {
    modelo.findAll.mockResolvedValue([
      {
        id: 4,
        enviado: false,
        tipoOperacionId: 1,
        nombre: 'ANA',
        primerApellido: 'LÓPEZ',
        segundoApellido: null,
      },
    ]);
    for (const c of Object.values(catalogos)) c.findAll.mockResolvedValue([]);
    const datos = await manejador.obtener(declaracion);
    expect(datos.registros[0]).toMatchObject({
      id: 4,
      nombreCompleto: 'ANA LÓPEZ',
    });
    expect(Object.keys(datos.catalogos)).toEqual(
      expect.arrayContaining(['titulares', 'instituciones', 'motivosBaja']),
    );
  });
});
