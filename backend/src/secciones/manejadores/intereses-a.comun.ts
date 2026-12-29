import { BadRequestException } from '@nestjs/common';
import { Model, ModelStatic, Op } from 'sequelize';
import { hoyMexico } from '../../common/fechas';
import { existeEnCatalogo, ItemCatalogo, listarCatalogo } from '../catalogos';

// Utilidades comunes de los manejadores de intereses (bloque A).

/** 400 si el id no existe en el catálogo (o está entre los excluidos que el formulario viejo no ofrece). */
export async function exigirCatalogo<M extends Model>(
  modelo: ModelStatic<M>,
  id: number | null | undefined,
  mensaje: string,
  excluidos: number[] = [],
): Promise<void> {
  if (
    id == null ||
    excluidos.includes(id) ||
    !(await existeEnCatalogo(modelo, id))
  ) {
    throw new BadRequestException(mensaje);
  }
}

/** Como exigirCatalogo, pero solo si hay valor (campos que no siempre aplican). */
export async function exigirCatalogoSiHay<M extends Model>(
  modelo: ModelStatic<M>,
  id: number | null | undefined,
  mensaje: string,
): Promise<void> {
  if (id != null) await exigirCatalogo(modelo, id, mensaje);
}

/** Catálogo `valor` ordenado por id sin los ids que el formulario viejo no ofrece. */
export function listarSin<M extends Model>(
  modelo: ModelStatic<M>,
  atributo: string,
  excluidos: number[],
  orden: 'id' | 'nombre' = 'id',
): Promise<ItemCatalogo[]> {
  return listarCatalogo(
    modelo,
    atributo,
    orden,
    excluidos.length ? { id: { [Op.notIn]: excluidos } } : {},
  );
}

/** Texto para guardar: solo si aplica; si no, null. */
export const siAplica = <T>(aplica: boolean, valor: T | null | undefined) =>
  aplica ? (valor ?? null) : null;

/** La fecha no puede ser posterior a hoy (el formulario viejo la borraba y avisaba). */
export function exigirFechaNoFutura(fecha: string, mensaje: string): void {
  const hoy = hoyMexico();
  if (fecha > hoy) throw new BadRequestException(mensaje);
}
