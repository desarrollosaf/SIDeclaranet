/**
 * De qué declaración es cada fila de `aclaraciones`. El sistema anterior guarda el id del
 * primer registro de la sección o, si está vacía, el de la declaración: un mismo número puede
 * ser un registro de la declaración O y el id de la declaración D.
 */
import { QueryTypes } from 'sequelize';
import type { Sequelize } from 'sequelize-typescript';
import type { DestinoAclaracion } from './destinos-aclaracion';

/** Declaración que podría ser la dueña; las fechas van en 'YYYY-MM-DD'. */
export interface CandidataAclaracion {
  id: number;
  fechaEnvio: string | null;
  fechaEnvioAclaracion: string | null;
}

export interface DatosDueno {
  /** Cuándo se escribió la aclaración ('YYYY-MM-DD'). */
  fecha: string | null;
  /** declaracion_id anotado en `aclaraciones_origen`. */
  origen: number | null;
  /** La dueña del registro con el id de la aclaración (O). */
  registro: CandidataAclaracion | null;
  /** La declaración con ese mismo id (D). */
  declaracion: CandidataAclaracion | null;
}

export interface AclaracionPropia {
  id: number;
  aclaracionableId: number;
  observaciones: string | null;
}

/** Id de la declaración dueña; null si no hay ninguna candidata. */
export function elegirDueno({
  fecha,
  origen,
  registro,
  declaracion,
}: DatosDueno): number | null {
  if (origen !== null) return origen;
  if (!registro || !declaracion || registro.id === declaracion.id) {
    return (registro ?? declaracion)?.id ?? null;
  }
  // La del registro va primero: gana los empates.
  const candidatas = [registro, declaracion];
  const masReciente = (lista: CandidataAclaracion[]) =>
    lista.reduce<CandidataAclaracion | null>(
      (mejor, c) =>
        !mejor || (c.fechaEnvio ?? '') > (mejor.fechaEnvio ?? '') ? c : mejor,
      null,
    );
  const yaEnviadas = candidatas.filter(
    (c) => fecha !== null && c.fechaEnvio !== null && c.fechaEnvio <= fecha,
  );
  const seguras = yaEnviadas.filter(
    (c) =>
      c.fechaEnvioAclaracion !== null &&
      (fecha ?? '') <= c.fechaEnvioAclaracion,
  );
  const abiertas = yaEnviadas.filter((c) => c.fechaEnvioAclaracion === null);
  return (masReciente(seguras) ?? masReciente(abiertas) ?? registro).id;
}

interface FilaAclaracion {
  id: number;
  tipo: string;
  aclaracionable_id: number;
  observaciones: string | null;
  fecha_aclaracion: string | null;
  creada: string | null;
  de_registro: number;
  origen: number | null;
}

interface FilaCandidata {
  id: number;
  registro_id?: number;
  fecha_envio: string | null;
  fecha_envio_aclaracion: string | null;
}

const FECHAS = (alias: string) =>
  `DATE_FORMAT(${alias}.fecha_envio, '%Y-%m-%d') AS fecha_envio, DATE_FORMAT(${alias}.fecha_envio_aclaracion, '%Y-%m-%d') AS fecha_envio_aclaracion`;

const candidata = (f: FilaCandidata): CandidataAclaracion => ({
  id: Number(f.id),
  fechaEnvio: f.fecha_envio,
  fechaEnvioAclaracion: f.fecha_envio_aclaracion,
});

const fechaDe = (f: FilaAclaracion): string | null =>
  /^\d{4}-\d{2}-\d{2}/.exec(f.fecha_aclaracion ?? '')?.[0] ?? f.creada;

/**
 * Aclaración vigente de cada sección de `destinos` que es de la declaración, por `clavePdf`:
 * la del primer registro que tenga una y, si ninguno, la guardada con el id de la declaración.
 * Los identificadores SQL salen solo de `DestinoAclaracion` (constantes).
 */
export async function aclaracionesPropias(
  sequelize: Sequelize,
  declaracionId: number,
  destinos: DestinoAclaracion[],
): Promise<Map<string, AclaracionPropia>> {
  const propias = new Map<string, AclaracionPropia>();
  if (destinos.length === 0) return propias;

  const reemplazos: Record<string, unknown> = { declaracionId };
  const condiciones: string[] = [];
  const deRegistro: string[] = [];
  destinos.forEach((destino, i) => {
    reemplazos[`t${i}`] = destino.tipo;
    const tipo = `a.aclaracionable_type = :t${i}`;
    let enRegistros = 'a.aclaracionable_id = :declaracionId';
    if (destino.tabla) {
      const filtros = [`\`${destino.claveDeclaracion}\` = :declaracionId`];
      if (destino.tipoColumna) {
        filtros.push(`\`${destino.tipoColumna}\` = :v${i}`);
        reemplazos[`v${i}`] = destino.tipoValor;
      }
      if (destino.soft) filtros.push('deleted_at IS NULL');
      enRegistros = `a.aclaracionable_id IN (SELECT \`${destino.pk}\` FROM \`${destino.tabla}\` WHERE ${filtros.join(' AND ')})`;
    }
    const respaldo = destino.conRespaldo
      ? ' OR a.aclaracionable_id = :declaracionId'
      : '';
    condiciones.push(`(${tipo} AND (${enRegistros}${respaldo}))`);
    deRegistro.push(`WHEN ${tipo} THEN ${enRegistros}`);
  });

  const filas = await sequelize.query<FilaAclaracion>(
    `SELECT a.id, a.aclaracionable_type AS tipo, a.aclaracionable_id, a.observaciones, a.fecha_aclaracion, DATE_FORMAT(a.created_at, '%Y-%m-%d') AS creada, CASE ${deRegistro.join(' ')} END AS de_registro, ao.declaracion_id AS origen FROM aclaraciones a LEFT JOIN aclaraciones_origen ao ON ao.aclaracion_id = a.id WHERE a.deleted_at IS NULL AND (${condiciones.join(' OR ')}) ORDER BY a.id`,
    { type: QueryTypes.SELECT, replacements: reemplazos },
  );

  const ajenas = await filasAjenas(sequelize, declaracionId, destinos, filas);

  for (const destino of destinos) {
    // Primero las de registro (por id de registro); el orden por id de aclaración ya viene.
    const [elegida] = filas
      .filter((f) => f.tipo === destino.tipo && !ajenas.has(f))
      .sort(
        (a, b) =>
          Number(b.de_registro) - Number(a.de_registro) ||
          Number(a.aclaracionable_id) - Number(b.aclaracionable_id),
      );
    if (!elegida) continue;
    propias.set(destino.clavePdf, {
      id: Number(elegida.id),
      aclaracionableId: Number(elegida.aclaracionable_id),
      observaciones: elegida.observaciones,
    });
  }
  return propias;
}

/** Filas de secciones con respaldo cuyo dueño es otra declaración. */
async function filasAjenas(
  sequelize: Sequelize,
  declaracionId: number,
  destinos: DestinoAclaracion[],
  filas: FilaAclaracion[],
): Promise<Set<FilaAclaracion>> {
  const ajenas = new Set<FilaAclaracion>();
  const ambiguas = destinos.filter((d) => d.conRespaldo);
  const sinOrigen: FilaAclaracion[] = [];
  for (const fila of filas) {
    if (!ambiguas.some((d) => d.tipo === fila.tipo)) continue;
    if (fila.origen === null) sinOrigen.push(fila);
    else if (Number(fila.origen) !== declaracionId) ajenas.add(fila);
  }
  if (sinOrigen.length === 0) return ajenas;

  const ids = [...new Set(sinOrigen.map((f) => Number(f.aclaracionable_id)))];
  const declaraciones = await sequelize.query<FilaCandidata>(
    `SELECT d.id, ${FECHAS('d')} FROM declaraciones d WHERE d.id IN (:ids)`,
    { type: QueryTypes.SELECT, replacements: { ids } },
  );

  for (const destino of ambiguas) {
    const delTipo = sinOrigen.filter((f) => f.tipo === destino.tipo);
    if (delTipo.length === 0 || !destino.tabla) continue;
    const esDeDeclaracion = destino.tipoColumna
      ? ` AND h.\`${destino.tipoColumna}\` = :tipoValor`
      : '';
    const duenas = await sequelize.query<FilaCandidata>(
      `SELECT h.\`${destino.pk}\` AS registro_id, o.id, ${FECHAS('o')} FROM \`${destino.tabla}\` h JOIN declaraciones o ON o.id = h.\`${destino.claveDeclaracion}\` WHERE h.\`${destino.pk}\` IN (:ids)${esDeDeclaracion}`,
      {
        type: QueryTypes.SELECT,
        replacements: {
          ids: delTipo.map((f) => Number(f.aclaracionable_id)),
          tipoValor: destino.tipoValor ?? null,
        },
      },
    );
    for (const fila of delTipo) {
      const id = Number(fila.aclaracionable_id);
      const registro = duenas.find((d) => Number(d.registro_id) === id);
      const declaracion = declaraciones.find((d) => Number(d.id) === id);
      const dueno = elegirDueno({
        fecha: fechaDe(fila),
        origen: null,
        registro: registro ? candidata(registro) : null,
        declaracion: declaracion ? candidata(declaracion) : null,
      });
      if (dueno !== declaracionId) ajenas.add(fila);
    }
  }
  return ajenas;
}
