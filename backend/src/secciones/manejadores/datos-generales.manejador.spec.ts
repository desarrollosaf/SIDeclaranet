import { BadRequestException } from '@nestjs/common';
import { TIPO_MOVIMIENTO, TIPO_OPERACION } from '../../declaracion/constantes';
import { DatosGeneralesManejador } from './datos-generales.manejador';

const declaracion = { id: 9, servidorPublicoId: 3 } as never;
const base = {
  correoPersonal: 'Ana@Correo.com ',
  telefonoPersonal: '7221234567',
  situacionPersonalId: 1,
  paisId: 1,
  nacionalidadId: 1,
};

describe('DatosGeneralesManejador', () => {
  const datosModel = { findByPk: jest.fn() };
  const servidorModel = { findByPk: jest.fn() };
  const catalogo = () => ({
    count: jest.fn().mockResolvedValue(1),
    findAll: jest.fn(),
  });
  const situacion = catalogo();
  const regimen = catalogo();
  const pais = catalogo();
  const nacionalidad = catalogo();
  const respuesta = catalogo();
  let manejador: DatosGeneralesManejador;

  const fila = (extra = {}) => ({
    tipoMovimientoId: TIPO_MOVIMIENTO.INICIAL,
    tipoOperacionId: null,
    enviado: false,
    update: jest.fn(),
    ...extra,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    for (const c of [situacion, regimen, pais, nacionalidad, respuesta]) {
      c.count.mockResolvedValue(1);
    }
    manejador = new DatosGeneralesManejador(
      datosModel as never,
      servidorModel as never,
      situacion as never,
      regimen as never,
      pais as never,
      nacionalidad as never,
      respuesta as never,
    );
  });

  it('guarda sin pareja: régimen y especificar quedan en null y tipo AGREGAR', async () => {
    const f = fila();
    datosModel.findByPk.mockResolvedValue(f);
    await manejador.guardar(declaracion, {
      ...base,
      regimenMatrimonialId: 3,
      regimenEspecificar: 'x',
    });
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({
        correoPersonal: 'ana@correo.com',
        regimenMatrimonialId: null,
        regimenEspecificar: null,
        respuestaId: null,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      }),
    );
  });

  it('con pareja exige régimen, y "otro" exige especificar', async () => {
    datosModel.findByPk.mockResolvedValue(fila());
    const conPareja = { ...base, situacionPersonalId: 2 };
    await expect(
      manejador.guardar(declaracion, conPareja),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.guardar(declaracion, { ...conPareja, regimenMatrimonialId: 3 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('con régimen "otro" guarda lo especificado en mayúsculas', async () => {
    const f = fila();
    datosModel.findByPk.mockResolvedValue(f);
    await manejador.guardar(declaracion, {
      ...base,
      situacionPersonalId: 5,
      regimenMatrimonialId: 3,
      regimenEspecificar: ' pacto ',
    });
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({
        regimenMatrimonialId: 3,
        regimenEspecificar: 'PACTO',
      }),
    );
  });

  it('la respuesta es obligatoria si no es declaración inicial', async () => {
    datosModel.findByPk.mockResolvedValue(
      fila({ tipoMovimientoId: TIPO_MOVIMIENTO.MODIFICACION }),
    );
    await expect(manejador.guardar(declaracion, base)).rejects.toThrow(
      'La respuesta es obligatoria',
    );
    const f = fila({ tipoMovimientoId: TIPO_MOVIMIENTO.MODIFICACION });
    datosModel.findByPk.mockResolvedValue(f);
    await manejador.guardar(declaracion, { ...base, respuestaId: 2 });
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ respuestaId: 2 }),
    );
  });

  it('si ya se envió el tipo pasa a MODIFICAR; si no, conserva el existente', async () => {
    const enviada = fila({ enviado: true });
    datosModel.findByPk.mockResolvedValue(enviada);
    await manejador.guardar(declaracion, base);
    expect(enviada.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
    const previa = fila({ tipoOperacionId: TIPO_OPERACION.SIN_CAMBIOS });
    datosModel.findByPk.mockResolvedValue(previa);
    await manejador.guardar(declaracion, base);
    expect(previa.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.SIN_CAMBIOS }),
    );
  });

  it('valida formato y que los ids existan en sus catálogos', async () => {
    datosModel.findByPk.mockResolvedValue(fila());
    await expect(
      manejador.guardar(declaracion, { ...base, telefonoPersonal: '123' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.guardar(declaracion, { ...base, correoPersonal: 'mal' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    pais.count.mockResolvedValue(0);
    await expect(manejador.guardar(declaracion, base)).rejects.toThrow(
      'El país no es válido',
    );
  });

  it('tieneDatos requiere correo, teléfono, situación, país y nacionalidad', async () => {
    datosModel.findByPk.mockResolvedValue({
      correoPersonal: 'a@b.c',
      telefonoPersonal: '1',
      situacionPersonalId: 1,
      paisId: 1,
      nacionalidadId: null,
    });
    expect(await manejador.tieneDatos(declaracion)).toBe(false);
    datosModel.findByPk.mockResolvedValue({
      correoPersonal: 'a@b.c',
      telefonoPersonal: '1',
      situacionPersonalId: 1,
      paisId: 1,
      nacionalidadId: 1,
    });
    expect(await manejador.tieneDatos(declaracion)).toBe(true);
  });

  it('obtener entrega los datos fijos del servidor y los catálogos', async () => {
    datosModel.findByPk.mockResolvedValue({ correoPersonal: null });
    servidorModel.findByPk.mockResolvedValue({
      nombre: 'ANA',
      primerApellido: 'LÓPEZ',
      segundoApellido: null,
      curp: 'C',
      rfc: 'R',
      homoclave: 'H',
    });
    for (const c of [situacion, regimen, pais, nacionalidad, respuesta]) {
      c.findAll.mockResolvedValue([]);
    }
    const datos = await manejador.obtener(declaracion);
    expect(datos.registros).toEqual([]);
    expect(datos.fijos).toMatchObject({ nombre: 'ANA', curp: 'C' });
    expect(Object.keys(datos.catalogos)).toEqual([
      'situacionesPersonales',
      'regimenesMatrimoniales',
      'paises',
      'nacionalidades',
      'respuestas',
    ]);
  });
});
