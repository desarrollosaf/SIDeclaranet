import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Model, ModelStatic, WhereOptions } from 'sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { existeEnCatalogo } from '../catalogos';
import { DomicilioPersonaDto } from '../dto/personas-comunes.dto';
import { Entidad, Municipio } from '../modelos/catalogos.model';
import { Domicilio } from '../modelos/domicilio.model';
import { MENSAJE_REGISTRO_NO_ENCONTRADO } from '../secciones.constantes';
import { validarDto } from '../validar-dto';
import { DatosSeccion } from './manejador-seccion';
import { FilaSeccion, ManejadorTabla } from './manejador-tabla.base';

// Piezas compartidas por pareja, dependientes, adeudos y préstamo o comodato.

// Valor de *_type de las relaciones polimórficas del sistema viejo (nombre de la clase PHP).
export const TIPO_MORPH = {
  PAREJA: 'App\\DatosPareja',
  DEPENDIENTE: 'App\\DependienteEconomico',
  PRESTAMO: 'App\\PrestamoComodato',
  INMUEBLE: 'App\\BienInmueble',
} as const;

// Ids fijos de catálogos.
export const CIUDADANO_MEXICANO = 1; // extranjeros.id
export const RESPUESTA_SI = 1; // respuestas.id
export const RESPUESTA_NO = 2;
export const LUGAR_MEXICO = 1; // lugar_donde_resides.id y lugares_ubicacion.id
export const LUGAR_EXTRANJERO = 2;
export const AMBITO_PUBLICO = 1; // ambitos_sectores.id
export const AMBITO_PRIVADO = 2;
export const AMBITO_OTRO = 3;
export const AMBITO_NINGUNO = 4;
export const REGIMEN_FISICA = 1; // regimen_fiscal.id
export const REGIMEN_MORAL = 2;
export const SECTOR_OTRO = 17; // sectores.id "otro (especifique)"

/** Falla con 400 si el id no existe en el catálogo (id vacío no se revisa). */
export async function exigirEnCatalogo<M extends Model>(
  modelo: ModelStatic<M>,
  id: number | null | undefined,
  mensaje: string,
  where: Record<string, unknown> = {},
): Promise<void> {
  if (id == null) return;
  if (!(await existeEnCatalogo(modelo, id, where))) {
    throw new BadRequestException(mensaje);
  }
}

/** Entidad y municipio del domicilio en México (el municipio debe ser de la entidad). */
export async function validarDomicilioMexico(
  dto: DomicilioPersonaDto,
  entidadModel: ModelStatic<Entidad>,
  municipioModel: ModelStatic<Municipio>,
): Promise<void> {
  if (dto.tipoDomicilio() !== 1) return;
  await exigirEnCatalogo(
    entidadModel,
    dto.entidadId,
    'La entidad federativa no es válida',
  );
  await exigirEnCatalogo(
    municipioModel,
    dto.municipioId,
    'El municipio o alcaldía no pertenece a la entidad federativa',
    { entidadId: dto.entidadId },
  );
}

/** Columnas de domicilios según el tipo; null si la persona no tiene domicilio propio. */
export function columnasDomicilio(
  dto: DomicilioPersonaDto,
): Record<string, unknown> | null {
  const tipo = dto.tipoDomicilio();
  if (tipo === 1) {
    return {
      calle: dto.calle ?? null,
      numExt: dto.numExt ?? null,
      numInt: dto.numInt ?? null,
      colonia: dto.colonia ?? null,
      entidadId: dto.entidadId ?? null,
      municipioId: dto.municipioId ?? null,
      codigoPostal: dto.codigoPostal ?? null,
      pais: null,
      entidad: null,
    };
  }
  if (tipo === 2) {
    // En el extranjero el viejo guardaba: ciudad en colonia, estado/provincia en entidad
    // (texto) y país en pais (texto).
    return {
      calle: dto.extCalle ?? null,
      numExt: dto.extNumExt ?? null,
      numInt: dto.extNumInt ?? null,
      colonia: dto.extCiudad ?? null,
      entidadId: null,
      municipioId: null,
      codigoPostal: dto.extCodigoPostal ?? null,
      pais: dto.extPais ?? null,
      entidad: dto.extEstado ?? null,
    };
  }
  return null;
}

/** Domicilio guardado -> campos planos del formulario (los del tipo que no aplica van null). */
export function registroDomicilio(
  d: Domicilio | undefined,
  tipo: number | null,
): Record<string, unknown> {
  const nacional = tipo === 1 && d;
  const extranjero = tipo === 2 && d;
  return {
    calle: nacional ? d.calle : null,
    numExt: nacional ? d.numExt : null,
    numInt: nacional ? d.numInt : null,
    colonia: nacional ? d.colonia : null,
    entidadId: nacional ? d.entidadId : null,
    municipioId: nacional ? d.municipioId : null,
    codigoPostal: nacional ? d.codigoPostal : null,
    extCalle: extranjero ? d.calle : null,
    extNumExt: extranjero ? d.numExt : null,
    extNumInt: extranjero ? d.numInt : null,
    extPais: extranjero ? d.pais : null,
    extEstado: extranjero ? d.entidad : null,
    extCiudad: extranjero ? d.colonia : null,
    extCodigoPostal: extranjero ? d.codigoPostal : null,
  };
}

/** Domicilios de varios padres (una consulta). */
export async function domiciliosDe(
  modelo: ModelStatic<Domicilio>,
  tipo: string,
  ids: number[],
): Promise<Map<number, Domicilio>> {
  if (ids.length === 0) return new Map();
  const filas = await modelo.findAll({
    where: { domiciliableType: tipo, domiciliableId: ids } as WhereOptions,
    order: [['id', 'ASC']],
  });
  const mapa = new Map<number, Domicilio>();
  for (const f of filas) mapa.set(Number(f.domiciliableId), f);
  return mapa;
}

/**
 * Crea, actualiza o borra el domicilio de un padre. `columnas` null = sin domicilio (se borra).
 * Un domicilio ya enviado pasa a MODIFICAR al cambiar.
 */
export async function sincronizarDomicilio(
  modelo: ModelStatic<Domicilio>,
  tipo: string,
  padreId: number,
  columnas: Record<string, unknown> | null,
): Promise<void> {
  const existente = await modelo.findOne({
    where: { domiciliableType: tipo, domiciliableId: padreId } as WhereOptions,
  });
  if (!columnas) {
    if (existente) await existente.destroy({ force: true });
    return;
  }
  if (existente) {
    await existente.update({
      ...columnas,
      tipoOperacionId: existente.enviado
        ? TIPO_OPERACION.MODIFICAR
        : existente.tipoOperacionId,
    } as never);
    return;
  }
  await modelo.create({
    ...columnas,
    domiciliableType: tipo,
    domiciliableId: padreId,
    tipoOperacionId: TIPO_OPERACION.AGREGAR,
  } as never);
}

/**
 * Sección cuyo registro tiene filas hijas en otras tablas (domicilio, dato laboral, bien
 * prestado). Guarda la fila y luego sus hijos, y mezcla los hijos al leer. Nunca crea nada al leer.
 * Todas las validaciones (también de los hijos) van en `columnas`, antes de escribir.
 */
export abstract class ManejadorConHijos<
  F extends FilaSeccion,
> extends ManejadorTabla<F> {
  /** Guarda los hijos del registro ya guardado. */
  protected abstract guardarHijos(
    declaracion: Declaracion,
    fila: F,
    dto: object,
  ): Promise<void>;

  /** Campos de los hijos (planos, camelCase) por id de registro. */
  protected abstract camposHijos(
    declaracion: Declaracion,
    filas: F[],
  ): Promise<Map<number, Record<string, unknown>>>;

  override async obtener(declaracion: Declaracion): Promise<DatosSeccion> {
    const datos = await super.obtener(declaracion);
    const ids = datos.registros.map((r) => Number(r['id']));
    if (ids.length === 0) return datos;
    const filas = await this.modelo.findAll({
      where: { id: ids } as WhereOptions,
    });
    const hijos = await this.camposHijos(declaracion, filas);
    datos.registros = datos.registros.map((r) => ({
      ...r,
      ...(hijos.get(Number(r['id'])) ?? {}),
    }));
    return datos;
  }

  private async armar(
    dto: object,
    declaracion: Declaracion,
  ): Promise<Record<string, unknown>> {
    const columnas = await this.columnas(dto, declaracion);
    return this.antesDeGuardar(columnas, declaracion);
  }

  override async guardar(declaracion: Declaracion, body: unknown) {
    const dto = await validarDto(this.clase, body);
    const columnas = await this.armar(dto, declaracion);
    let fila = await this.modelo.findOne({ where: this.vigentes(declaracion) });
    if (fila) {
      await fila.update({
        ...columnas,
        tipoOperacionId: fila.enviado
          ? TIPO_OPERACION.MODIFICAR
          : fila.tipoOperacionId,
      } as never);
    } else {
      fila = await this.modelo.create({
        ...columnas,
        ...this.filtro(declaracion),
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      } as never);
    }
    await this.guardarHijos(declaracion, fila, dto);
  }

  override async crear(declaracion: Declaracion, body: unknown) {
    const dto = await validarDto(this.clase, body);
    const columnas = await this.armar(dto, declaracion);
    const fila = await this.modelo.create({
      ...columnas,
      ...this.filtro(declaracion),
      tipoOperacionId: TIPO_OPERACION.AGREGAR,
    } as never);
    await this.guardarHijos(declaracion, fila, dto);
  }

  override async actualizar(
    declaracion: Declaracion,
    registroId: number,
    body: unknown,
  ) {
    const fila = await this.buscarFila(declaracion, registroId);
    const dto = await validarDto(this.clase, body);
    const columnas = await this.armar(dto, declaracion);
    await fila.update({
      ...columnas,
      tipoOperacionId: fila.enviado
        ? TIPO_OPERACION.MODIFICAR
        : fila.tipoOperacionId,
    } as never);
    await this.guardarHijos(declaracion, fila, dto);
  }

  /** Registro vigente de la declaración (404 si no existe: nunca se busca solo por id). */
  protected async buscarFila(
    declaracion: Declaracion,
    registroId: number,
  ): Promise<F> {
    const fila = await this.modelo.findOne({
      where: { ...this.vigentes(declaracion), id: registroId } as WhereOptions,
    });
    if (!fila) throw new NotFoundException(MENSAJE_REGISTRO_NO_ENCONTRADO);
    return fila;
  }
}
