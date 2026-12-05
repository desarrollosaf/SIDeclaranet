import { NotFoundException } from '@nestjs/common';
import { Model, ModelStatic, WhereOptions } from 'sequelize';

export interface ItemCatalogo {
  id: number;
  nombre: string;
}

export type Catalogos = Record<string, ItemCatalogo[]>;

/** Lee un catálogo { id, texto } y lo devuelve como { id, nombre }, ordenado por id o por nombre. */
export async function listarCatalogo<M extends Model>(
  modelo: ModelStatic<M>,
  atributo: string,
  orden: 'id' | 'nombre' = 'id',
  where: Record<string, unknown> = {},
): Promise<ItemCatalogo[]> {
  const filas = await modelo.findAll({
    attributes: ['id', atributo],
    where: where as WhereOptions,
    order: [[orden === 'id' ? 'id' : atributo, 'ASC']],
  });
  return filas.map((f) => ({
    id: Number(f.get('id')),
    nombre: String((f.get(atributo) as string | null) ?? ''),
  }));
}

/** true si el id existe en el catálogo. */
export async function existeEnCatalogo<M extends Model>(
  modelo: ModelStatic<M>,
  id: number | null | undefined,
  where: Record<string, unknown> = {},
): Promise<boolean> {
  if (id == null) return false;
  return (await modelo.count({ where: { ...where, id } as WhereOptions })) > 0;
}

// ----- Catálogos dependientes (GET /catalogos/:nombre?padre=ID) -------------------

/** Catálogo cuyas opciones dependen del valor de otro campo (municipios por entidad, etc.). */
export interface CatalogoDependiente {
  /** Nombre en la URL: lista blanca, nada fuera de ella se consulta. */
  nombre: string;
  listar(padreId: number): Promise<ItemCatalogo[]>;
}

/** Arma un catálogo dependiente simple: filas de `modelo` con `columnaPadre = padre`. */
export function catalogoDependiente<M extends Model>(
  nombre: string,
  modelo: ModelStatic<M>,
  atributo: string,
  columnaPadre: string,
  orden: 'id' | 'nombre' = 'nombre',
): CatalogoDependiente {
  return {
    nombre,
    listar: (padreId) =>
      listarCatalogo(modelo, atributo, orden, { [columnaPadre]: padreId }),
  };
}

/** Busca un catálogo dependiente en la lista blanca; 404 si no está registrado. */
export function resolverCatalogoDependiente(
  registro: CatalogoDependiente[],
  nombre: string,
): CatalogoDependiente {
  const catalogo = registro.find((c) => c.nombre === nombre);
  if (!catalogo) throw new NotFoundException('Catálogo no encontrado');
  return catalogo;
}
