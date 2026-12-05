import { BadRequestException } from '@nestjs/common';
import { ModelStatic } from 'sequelize';
import { Model } from 'sequelize-typescript';
import { ItemCatalogo, existeEnCatalogo } from '../catalogos';
import { BienTipoMoneda } from '../modelos/catalogos-bienes.model';

// Utilidades de los manejadores de bienes (inmuebles, vehículos, muebles e inversiones).

/** 400 si el id no existe en el catálogo. */
export async function exigirEnCatalogo<M extends Model>(
  modelo: ModelStatic<M>,
  id: number | null | undefined,
  mensaje: string,
  where: Record<string, unknown> = {},
): Promise<void> {
  if (!(await existeEnCatalogo(modelo, id, where))) {
    throw new BadRequestException(mensaje);
  }
}

/** Igual que exigirEnCatalogo pero un id vacío (no aplica) se acepta. */
export async function exigirSiHay<M extends Model>(
  modelo: ModelStatic<M>,
  id: number | null | undefined,
  mensaje: string,
): Promise<void> {
  if (id != null) await exigirEnCatalogo(modelo, id, mensaje);
}

/** AAAA-MM-DD de hoy (UTC-6, hora del centro de México, como el servidor viejo). */
export function hoyIso(ahora: Date = new Date()): string {
  return new Date(ahora.getTime() - 6 * 3600 * 1000).toISOString().slice(0, 10);
}

/** 400 si la fecha es posterior a hoy (el sistema viejo no deja fechas futuras). */
export function exigirFechaNoFutura(fecha: string, mensaje: string): void {
  if (fecha > hoyIso()) throw new BadRequestException(mensaje);
}

/** Monedas con el peso mexicano (MXN) primero y el resto por nombre, como el sistema viejo. */
export async function listarMonedas(
  modelo: ModelStatic<BienTipoMoneda>,
): Promise<ItemCatalogo[]> {
  const filas = await modelo.findAll({
    attributes: ['id', 'valor', 'clave'],
    order: [['valor', 'ASC']],
  });
  const items = filas.map((f) => ({
    id: Number(f.get('id')),
    nombre: String(f.get('valor') ?? ''),
    mxn: f.get('clave') === 'MXN',
  }));
  return [...items.filter((i) => i.mxn), ...items.filter((i) => !i.mxn)].map(
    ({ id, nombre }) => ({ id, nombre }),
  );
}

/** Corre `fn` en una transacción si el modelo tiene conexión (en pruebas con mocks no). */
export function enTransaccion<T>(
  modelo: { sequelize?: unknown },
  fn: (transaction?: unknown) => Promise<T>,
): Promise<T> {
  const sequelize = modelo.sequelize as
    | { transaction: <R>(f: (t: unknown) => Promise<R>) => Promise<R> }
    | undefined;
  return sequelize?.transaction
    ? sequelize.transaction((t) => fn(t))
    : fn(undefined);
}

/** Elige el valor de la rama de persona física (1) o moral (2); otra cosa = null. */
export function porTipoPersona<T>(
  tipo: number | null | undefined,
  fisica: T | null | undefined,
  moral: T | null | undefined,
): T | null {
  if (Number(tipo) === 1) return fisica ?? null;
  if (Number(tipo) === 2) return moral ?? null;
  return null;
}
