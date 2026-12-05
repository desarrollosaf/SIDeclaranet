import { EstadoVisual } from '../../../shared/ag-grid/estado-celda';
import { RegistroSeccion } from '../../../core/services/secciones.service';

export const TIPOS_OPERACION: Record<number, EstadoVisual> = {
  1: { texto: 'Agregar', tono: 'ok' },
  2: { texto: 'Modificar', tono: 'info' },
  3: { texto: 'Sin cambios', tono: 'neutro' },
  4: { texto: 'Baja', tono: 'error' },
};
export const TIPO_BAJA = 4;
/** motivo_bajas.id «otro»: pide especificar. */
export const MOTIVO_BAJA_OTRO = 4;

export function estadoOperacion(registro: RegistroSeccion): EstadoVisual {
  return TIPOS_OPERACION[registro.tipoOperacionId ?? 0] ?? { texto: '—', tono: 'neutro' };
}
