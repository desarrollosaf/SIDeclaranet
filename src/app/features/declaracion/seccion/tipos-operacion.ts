import { EstadoVisual } from '../../../shared/ag-grid/estado-celda';
import { RegistroSeccion } from '../../../core/services/secciones.service';

/** Textos en pantalla del tipo de operación (el catálogo y el PDF conservan Agregar/Modificar/Sin cambios/Baja). */
export const TIPOS_OPERACION: Record<number, EstadoVisual> = {
  1: { texto: 'Nuevo', tono: 'ok' },
  2: { texto: 'Modificado', tono: 'info' },
  3: { texto: 'Sin cambios', tono: 'neutro' },
  4: { texto: 'Dado de baja', tono: 'error' },
};
/** Alta en esta declaración: no lleva etiqueta en pantalla. */
export const TIPO_ALTA = 1;
export const TIPO_BAJA = 4;
/** motivo_bajas.id «otro»: pide especificar. */
export const MOTIVO_BAJA_OTRO = 4;

export function estadoOperacion(registro: RegistroSeccion): EstadoVisual {
  return TIPOS_OPERACION[registro.tipoOperacionId ?? 0] ?? { texto: '—', tono: 'neutro' };
}
