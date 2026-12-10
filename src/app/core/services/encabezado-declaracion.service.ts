import { Injectable, signal } from '@angular/core';
/** Datos de la declaración abierta que se muestran en la barra superior (como en el viejo). */
export interface EncabezadoDeclaracion {
  /** «Declaración de Situación Patrimonial y de Intereses» o «Declaración de Intereses». */
  titulo: string;
  /** «Inicial», «Por Modificación», «Conclusión» o vacío (intereses). */
  tipo: string;
  /** «(Pendiente de entrega)» o «(Enviada)». */
  estado: string;
}

@Injectable({ providedIn: 'root' })
export class EncabezadoDeclaracionService {
  readonly actual = signal<EncabezadoDeclaracion | null>(null);
}

/** Tipo como lo nombra el Declaranet viejo en su barra superior. */
export function tipoCorto(tipoMovimientoId: number): string {
  if (tipoMovimientoId === 1 || tipoMovimientoId === 2) return 'Inicial';
  if (tipoMovimientoId === 3) return 'Por Modificación';
  if (tipoMovimientoId === 4) return 'Conclusión';
  return '';
}
