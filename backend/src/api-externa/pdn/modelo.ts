// Modelos al estilo Eloquent para la traducción literal de la API PDN: cada propiedad se lee
// como en Laravel 7 (columna, si no relación, si no null) y las relaciones se cargan bajo
// demanda. Como el código traducido es síncrono, al tocar una relación que aún no se carga se
// lanza FaltaRelacion; el ejecutor la carga (en lote para todas las instancias) y repite.
import {
  Coleccion,
  ErrorPhp,
  ObjetoPhp,
  PhpArray,
  Serializable,
  Valor,
} from './php';

export interface DefRelacion {
  tipo: string;
  modelo: string;
  foreignKey?: string;
  ownerKey?: string | null;
  localKey?: string;
  morphType?: string;
  morphClass?: string;
  /** ->withDefault([...]): modelo con esos atributos cuando no hay relacionado. */
  withDefault?: Record<string, string | number | null> | boolean | string;
}

export interface DefModelo {
  tabla: string;
  conexion: string;
  pk: string;
  softDeletes: boolean;
  relaciones: Record<string, DefRelacion>;
  errores?: Record<string, string>;
}

export type Fila = Record<string, Valor>;

/** Consulta SQL preparada en la conexión indicada ('mysql' = declaranet, 'mysql2' = cddiputados). */
export type ConsultaBd = (
  conexion: string,
  sql: string,
  params: Valor[],
) => Promise<Fila[]>;

export class FaltaRelacion extends Error {
  constructor(
    readonly clase: string,
    readonly metodo: string,
  ) {
    super(`Relación sin cargar: ${clase}.${metodo}`);
  }
}

export class Modelo implements ObjetoPhp, Serializable {
  readonly relaciones = new Map<string, Valor>();

  constructor(
    readonly clase: string,
    readonly attrs: Fila,
  ) {}

  propiedad(nombre: string): Valor {
    if (Object.prototype.hasOwnProperty.call(this.attrs, nombre))
      return this.attrs[nombre];
    const def = MODELOS_REF.defs[this.clase];
    const metodo = Object.keys(def.relaciones).find(
      (m) => m.toLowerCase() === nombre.toLowerCase(),
    );
    if (!metodo) {
      const error = Object.entries(def.errores ?? {}).find(
        ([m]) => m.toLowerCase() === nombre.toLowerCase(),
      );
      if (error) throw new ErrorPhp(error[1]);
      return null;
    }
    if (this.relaciones.has(metodo))
      return this.relaciones.get(metodo) as Valor;
    throw new FaltaRelacion(this.clase, metodo);
  }

  /** Model::toArray(): columnas y relaciones cargadas. */
  aJsonPhp(): Valor {
    const a = new PhpArray();
    for (const [k, v] of Object.entries(this.attrs)) a.poner(k, v);
    for (const [k, v] of this.relaciones) {
      a.poner(k.replace(/([a-z\d])([A-Z])/g, '$1_$2').toLowerCase(), v);
    }
    return a;
  }
}

/** Registro de modelos (se inyecta una vez; evita guardar la definición en cada instancia). */
export const MODELOS_REF: { defs: Record<string, DefModelo> } = { defs: {} };

const LOTE = 1000;

/** Texto de una llave (las llaves de la base son escalares). */
const txt = (v: Valor): string =>
  typeof v === 'object' && v !== null ? '' : `${v}`;

function igualMysql(a: Valor, b: Valor): boolean {
  if (a === null || b === null) return false;
  if (typeof a === 'number' || typeof b === 'number')
    return Number(a) === Number(b);
  return txt(a).toLowerCase().trimEnd() === txt(b).toLowerCase().trimEnd();
}

const llave = (v: Valor) =>
  typeof v === 'string' ? v.toLowerCase().trimEnd() : txt(v);

/** Instancias de una petición y carga de sus relaciones. */
export class Contexto {
  private readonly instancias = new Map<string, Modelo[]>();

  constructor(
    readonly defs: Record<string, DefModelo>,
    private readonly consulta: ConsultaBd,
  ) {
    MODELOS_REF.defs = defs;
  }

  nuevo(clase: string, attrs: Fila): Modelo {
    const m = new Modelo(clase, attrs);
    const lista = this.instancias.get(clase) ?? [];
    lista.push(m);
    this.instancias.set(clase, lista);
    return m;
  }

  /** Repite fn hasta que no falte ninguna relación por cargar. */
  async ejecutar<T>(fn: () => T): Promise<T> {
    for (;;) {
      try {
        return fn();
      } catch (e) {
        if (!(e instanceof FaltaRelacion)) throw e;
        await this.cargar(e.clase, e.metodo);
      }
    }
  }

  private async filas(
    def: DefModelo,
    columna: string,
    valores: Valor[],
    extra = '',
    extraParams: Valor[] = [],
  ): Promise<Fila[]> {
    const r: Fila[] = [];
    for (let i = 0; i < valores.length; i += LOTE) {
      const parte = valores.slice(i, i + LOTE);
      const sql =
        `select * from \`${def.tabla}\` where \`${columna}\` in (${parte.map(() => '?').join(', ')})` +
        extra +
        (def.softDeletes
          ? ` and \`${def.tabla}\`.\`deleted_at\` is null`
          : '') +
        ` order by \`${def.pk}\` asc`;
      r.push(
        ...(await this.consulta(def.conexion, sql, [...parte, ...extraParams])),
      );
    }
    return r;
  }

  /** Resultado vacío de belongsTo/hasOne: null o el modelo de withDefault(). */
  private porDefecto(rel: DefRelacion): Modelo | null {
    if (rel.withDefault === undefined || rel.withDefault === false) return null;
    if (typeof rel.withDefault !== 'object') {
      if (rel.withDefault === true) return this.nuevo(rel.modelo, {});
      throw new ErrorPhp(
        `withDefault con closure no soportado (${rel.modelo})`,
      );
    }
    return this.nuevo(rel.modelo, { ...rel.withDefault });
  }

  async cargar(clase: string, metodo: string): Promise<void> {
    const rel = this.defs[clase].relaciones[metodo];
    const destino = this.defs[rel.modelo];
    const pendientes = (this.instancias.get(clase) ?? []).filter(
      (m) => !m.relaciones.has(metodo),
    );
    if (!destino) throw new ErrorPhp(`Modelo ${rel.modelo} no registrado`);

    if (rel.tipo === 'BelongsTo') {
      const fk = rel.foreignKey as string;
      const owner = rel.ownerKey as string;
      const valores = [
        ...new Map(
          pendientes
            .map((m) => m.attrs[fk] ?? null)
            .filter((v) => v !== null)
            .map((v) => [llave(v), v]),
        ).values(),
      ];
      const filas = valores.length
        ? await this.filas(destino, owner, valores)
        : [];
      const cache = new Map<Fila, Modelo>();
      for (const m of pendientes) {
        const v = m.attrs[fk] ?? null;
        const fila =
          v === null ? undefined : filas.find((f) => igualMysql(f[owner], v));
        if (!fila) {
          m.relaciones.set(metodo, this.porDefecto(rel));
          continue;
        }
        if (!cache.has(fila)) cache.set(fila, this.nuevo(rel.modelo, fila));
        m.relaciones.set(metodo, cache.get(fila) as Modelo);
      }
      return;
    }

    if (['HasOne', 'HasMany', 'MorphOne', 'MorphMany'].includes(rel.tipo)) {
      const fk = rel.foreignKey as string;
      const local = rel.localKey as string;
      const uno = rel.tipo === 'HasOne' || rel.tipo === 'MorphOne';
      const valores = [
        ...new Map(
          pendientes
            .map((m) => m.attrs[local] ?? null)
            .filter((v) => v !== null)
            .map((v) => [llave(v), v]),
        ).values(),
      ];
      const morph = rel.morphType
        ? ` and \`${destino.tabla}\`.\`${rel.morphType}\` = ?`
        : '';
      const filas = valores.length
        ? await this.filas(
            destino,
            fk,
            valores,
            morph,
            rel.morphType ? [rel.morphClass as string] : [],
          )
        : [];
      const porLlave = new Map<string, Modelo[]>();
      for (const f of filas) {
        const k = llave(f[fk]);
        const lista = porLlave.get(k) ?? [];
        lista.push(this.nuevo(rel.modelo, f));
        porLlave.set(k, lista);
      }
      for (const m of pendientes) {
        const v = m.attrs[local] ?? null;
        const lista = v === null ? [] : (porLlave.get(llave(v)) ?? []);
        m.relaciones.set(
          metodo,
          uno ? (lista[0] ?? this.porDefecto(rel)) : new Coleccion([...lista]),
        );
      }
      return;
    }

    throw new ErrorPhp(
      `Relación ${rel.tipo} (${clase}.${metodo}) no soportada`,
    );
  }
}
