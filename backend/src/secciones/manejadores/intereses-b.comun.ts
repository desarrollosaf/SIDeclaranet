import { BadRequestException } from '@nestjs/common';
import { Model, ModelStatic } from 'sequelize';
import { existeEnCatalogo, ItemCatalogo, listarCatalogo } from '../catalogos';

// Piezas compartidas por los manejadores del bloque intereses-b.

/** 400 con `mensaje` si el id no existe en el catálogo (con filtro opcional). */
export async function exigirCatalogo<M extends Model>(
  modelo: ModelStatic<M>,
  id: number | null | undefined,
  mensaje: string,
  where: Record<string, unknown> = {},
): Promise<void> {
  if (!(await existeEnCatalogo(modelo, id, where))) {
    throw new BadRequestException(mensaje);
  }
}

/** Monedas con el peso mexicano (MXN) primero y el resto por nombre, como el sistema viejo. */
export async function listarMonedas<M extends Model>(
  modelo: ModelStatic<M>,
): Promise<ItemCatalogo[]> {
  const todas = await listarCatalogo(modelo, 'valor', 'nombre');
  const mexicanas = await modelo.findAll({
    attributes: ['id'],
    where: { clave: 'MXN' } as never,
  });
  const ids = new Set(mexicanas.map((m) => Number(m.get('id'))));
  return [
    ...todas.filter((m) => ids.has(m.id)),
    ...todas.filter((m) => !ids.has(m.id)),
  ];
}

/** Une con espacios los textos con valor (nombre completo, nombre o razón social...). */
export const unir = (...partes: (string | null | undefined)[]): string =>
  partes.filter((p) => !!p).join(' ');
