import { BadRequestException } from '@nestjs/common';
import { Model, ModelStatic } from 'sequelize';
import { existeEnCatalogo } from '../catalogos';

/** Responde 400 si `id` (cuando no es null) no existe en el catálogo. */
export async function exigirCatalogo<M extends Model>(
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

/** Número o null: Sequelize devuelve BIGINT/DOUBLE como número o como texto según el driver. */
export function aNumero(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === '') return null;
  const n = Number(valor);
  return Number.isFinite(n) ? n : null;
}
