import { ZONA_MEXICO } from '../common/fechas';

/** Hora actual (HH:mm:ss, 24 horas) en la zona horaria de México. */
export function horaMexico(ahora: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONA_MEXICO,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(ahora);
}
