import { hoyMexico } from '../common/fechas';
import { TIPO_MOVIMIENTO } from './constantes';

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

/**
 * True si es una modificación y todavía no llega la fecha límite (FECHA_LIMITE_MODIFICACION):
 * antes de esa fecha no se envía ni se muestra su PDF, como en el sistema anterior.
 */
export function antesDeFechaLimite(
  tipoMovimientoId: number | null | undefined,
  fechaLimite: string | null | undefined,
  hoy: string = hoyMexico(),
): boolean {
  if (tipoMovimientoId !== TIPO_MOVIMIENTO.MODIFICACION) return false;
  if (!fechaLimite || !/^\d{4}-\d{2}-\d{2}$/.test(fechaLimite)) return false;
  return hoy < fechaLimite;
}

/** "2026-05-01" → "1 de mayo de 2026". */
export function textoFechaLimite(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  return `${dia} de ${MESES[mes - 1]} de ${anio}`;
}

/**
 * Fecha límite (YYYY-MM-DD) si es una modificación y hoy todavía es anterior; null si ya se
 * puede enviar o ver. La comparten el envío y el PDF; la fecha viene de `modificacion.fechaLimite`.
 */
export function fechaLimitePendiente(
  tipoMovimientoId: number | null | undefined,
  fechaLimite: string | null | undefined,
  hoy: string = hoyMexico(),
): string | null {
  return antesDeFechaLimite(tipoMovimientoId, fechaLimite, hoy)
    ? (fechaLimite ?? null)
    : null;
}
