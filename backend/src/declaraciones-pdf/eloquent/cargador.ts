import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/sequelize';
import { QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { Coleccion, Modelo } from '../blade/valores';
import { CATALOGO } from './catalogo';
import { CATALOGOS_FIJOS } from './catalogos-fijos';
import type { Arbol, RelacionMeta } from './tipos';

type Fila = Record<string, unknown>;

/** Lo que tarda en verse un cambio hecho a un catálogo. */
const VIGENCIA_CATALOGOS_MS = 60_000;

/** Filas ya leídas de un catálogo por llave; null = ese id no existe. */
interface Memoria {
  vence: number;
  filas: Map<string, Fila | null>;
}

const dosDigitos = (n: number) => String(n).padStart(2, '0');

/**
 * Carga modelos con sus relaciones por adelantado (eager loading) usando SQL
 * parametrizado, y los entrega como `Modelo`s que se leen igual que en Eloquent.
 * Solo lectura.
 */
@Injectable()
export class CargadorEloquent {
  private readonly tiposColumna = new Map<Sequelize, Map<string, string>>();
  private readonly catalogos = new Map<string, Memoria>();

  constructor(
    @InjectConnection() private readonly principal: Sequelize,
    @InjectConnection('declaranet') private readonly declaranet: Sequelize,
  ) {}

  /** Una fila por llave primaria (o por varias columnas), con sus relaciones. */
  async buscar(
    clase: string,
    donde: Record<string, string | number>,
    arbol: Arbol,
  ): Promise<Modelo | null> {
    const meta = this.meta(clase);
    const condiciones = Object.keys(donde).map(
      (c) => `\`${this.columna(c)}\` = :${c}`,
    );
    const filas = await this.consultar(
      clase,
      `SELECT * FROM \`${meta.tabla}\` WHERE ${condiciones.join(' AND ')}${this.borrado(clase)} ORDER BY \`${meta.pk}\` LIMIT 1`,
      donde,
    );
    if (filas.length === 0) return null;
    const modelo = new Modelo(clase, filas[0]);
    await this.cargarRelaciones([modelo], arbol);
    return modelo;
  }

  /** Precarga en `modelos` (todos de la misma clase) las relaciones del árbol. */
  async cargarRelaciones(modelos: Modelo[], arbol: Arbol): Promise<void> {
    if (modelos.length === 0) return;
    const clase = modelos[0].clase;
    const meta = this.meta(clase);
    for (const [nombre, subarbol] of Object.entries(arbol)) {
      const rel = meta.relaciones[nombre];
      if (!rel) continue;
      const hijos = await this.cargarRelacion(modelos, rel);
      if (hijos.length > 0) await this.cargarRelaciones(hijos, subarbol);
    }
  }

  private async cargarRelacion(
    padres: Modelo[],
    rel: RelacionMeta,
  ): Promise<Modelo[]> {
    const destino = this.meta(rel.destino);
    const clavePadre = rel.claveLocal;
    const valores = [
      ...new Set(
        padres
          .map((p) => p.atributos[clavePadre])
          .filter((v) => v !== null && v !== undefined),
      ),
    ] as (string | number)[];
    const columnaDestino = rel.claveDestino;
    const unico =
      rel.tipo === 'belongsTo' ||
      rel.tipo === 'hasOne' ||
      rel.tipo === 'morphOne';
    const clave = rel.nombre.toLowerCase();

    let filas: Fila[] = [];
    if (valores.length > 0) {
      const fijo =
        columnaDestino === destino.pk && CATALOGOS_FIJOS.has(rel.destino);
      filas = fijo
        ? await this.filasDeCatalogo(rel, valores)
        : await this.filasDe(rel, valores);
    }

    const porClave = new Map<string, Modelo[]>();
    const hijos: Modelo[] = [];
    for (const fila of filas) {
      const hijo = new Modelo(rel.destino, fila);
      hijos.push(hijo);
      const k = String(fila[columnaDestino]);
      const lista = porClave.get(k);
      if (lista) lista.push(hijo);
      else porClave.set(k, [hijo]);
    }

    for (const padre of padres) {
      const v = padre.atributos[clavePadre] as
        string | number | null | undefined;
      const encontrados =
        v === null || v === undefined ? [] : (porClave.get(String(v)) ?? []);
      padre.relaciones.set(
        clave,
        unico
          ? (encontrados.at(rel.ultima ? -1 : 0) ?? null)
          : Coleccion.from(encontrados),
      );
    }
    return hijos;
  }

  private filasDe(
    rel: RelacionMeta,
    valores: (string | number)[],
  ): Promise<Fila[]> {
    const destino = this.meta(rel.destino);
    const extra =
      rel.tipoColumna && rel.tipoValor
        ? ` AND \`${this.columna(rel.tipoColumna)}\` = :tipoValor`
        : '';
    return this.consultar(
      rel.destino,
      `SELECT * FROM \`${destino.tabla}\` WHERE \`${this.columna(rel.claveDestino)}\` IN (:valores)${extra}${this.borrado(rel.destino)} ORDER BY \`${destino.pk}\``,
      { valores, tipoValor: rel.tipoValor ?? null },
    );
  }

  /** Como `filasDe`, pero solo consulta los ids que la memoria del catálogo no tiene. */
  private async filasDeCatalogo(
    rel: RelacionMeta,
    valores: (string | number)[],
  ): Promise<Fila[]> {
    const { pk } = this.meta(rel.destino);
    let memoria = this.catalogos.get(rel.destino);
    if (!memoria || Date.now() >= memoria.vence) {
      memoria = {
        vence: Date.now() + VIGENCIA_CATALOGOS_MS,
        filas: new Map(),
      };
      this.catalogos.set(rel.destino, memoria);
    }
    const { filas } = memoria;

    const faltan = valores.filter((v) => !filas.has(String(v)));
    if (faltan.length > 0) {
      // Se anota solo después de consultar: un error no deja nada guardado.
      const nuevas = await this.filasDe(rel, faltan);
      for (const v of faltan) filas.set(String(v), null);
      for (const fila of nuevas) {
        filas.set(String(fila[pk]), Object.freeze(fila));
      }
    }

    // Sin repetidos (3 y "3" son la misma fila) y en orden de llave, como el SQL.
    return [...new Set(valores.map(String))]
      .map((k) => filas.get(k))
      .filter((f): f is Fila => !!f)
      .sort((a, b) => Number(a[pk]) - Number(b[pk]));
  }

  // ------------------------------------------------------------ infraestructura

  private meta(clase: string) {
    const meta = CATALOGO[clase];
    if (!meta) throw new Error(`Modelo sin catálogo: ${clase}`);
    return meta;
  }

  /** Solo identificadores simples: las columnas vienen del catálogo, nunca del usuario. */
  private columna(nombre: string): string {
    if (!/^\w+$/.test(nombre)) throw new Error(`Columna no válida: ${nombre}`);
    return nombre;
  }

  private borrado(clase: string): string {
    return this.meta(clase).soft ? ' AND `deleted_at` IS NULL' : '';
  }

  private conexion(clase: string): Sequelize {
    return this.meta(clase).conexion === 'principal'
      ? this.principal
      : this.declaranet;
  }

  private async consultar(
    clase: string,
    sql: string,
    replacements: Record<string, unknown>,
  ): Promise<Fila[]> {
    const conexion = this.conexion(clase);
    const tipos = await this.tiposDe(conexion);
    const tabla = this.meta(clase).tabla;
    const filas = await conexion.query<Fila>(sql, {
      type: QueryTypes.SELECT,
      replacements: replacements,
    });
    return filas.map((fila) => this.normalizar(fila, tabla, tipos));
  }

  /** PDO devolvía fechas como texto ("Y-m-d" / "Y-m-d H:i:s"): se hace lo mismo. */
  private normalizar(fila: Fila, tabla: string, tipos: Map<string, string>) {
    const salida: Fila = {};
    for (const [col, valor] of Object.entries(fila)) {
      if (valor instanceof Date) {
        const f = `${valor.getUTCFullYear()}-${dosDigitos(valor.getUTCMonth() + 1)}-${dosDigitos(valor.getUTCDate())}`;
        salida[col] =
          tipos.get(`${tabla}.${col}`) === 'date'
            ? f
            : `${f} ${dosDigitos(valor.getUTCHours())}:${dosDigitos(valor.getUTCMinutes())}:${dosDigitos(valor.getUTCSeconds())}`;
      } else {
        salida[col] = valor;
      }
    }
    return salida;
  }

  private async tiposDe(conexion: Sequelize): Promise<Map<string, string>> {
    let tipos = this.tiposColumna.get(conexion);
    if (!tipos) {
      const filas = await conexion.query<{ t: string; c: string; d: string }>(
        'SELECT table_name AS t, column_name AS c, data_type AS d FROM information_schema.columns WHERE table_schema = DATABASE()',
        { type: QueryTypes.SELECT },
      );
      tipos = new Map(filas.map((f) => [`${f.t}.${f.c}`, f.d]));
      this.tiposColumna.set(conexion, tipos);
    }
    return tipos;
  }
}
