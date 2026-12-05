import { FilaSeccion, ManejadorTabla } from './manejador-tabla.base';
import { DatosSeccion, ManejadorSubLista } from './manejador-seccion';
import { Declaracion } from '../../database/models/declaracion.model';

// Base de una lista anidada en su propia tabla (p. ej. empleos de la pareja). Hereda las reglas
// de tipo de operación y motivo de baja. `filtro(declaracion, padreId)` debe incluir la FK del
// padre; el servicio ya comprobó antes que el padre pertenece a la declaración.
export abstract class ManejadorSubTabla<F extends FilaSeccion>
  extends ManejadorTabla<F>
  implements ManejadorSubLista
{
  abstract readonly sub: string;

  obtenerSub(declaracion: Declaracion, padreId: number): Promise<DatosSeccion> {
    return this.obtenerEn(declaracion, padreId);
  }

  crearSub(
    declaracion: Declaracion,
    padreId: number,
    body: unknown,
  ): Promise<void> {
    return this.crearEn(declaracion, body, padreId);
  }

  actualizarSub(
    declaracion: Declaracion,
    padreId: number,
    subId: number,
    body: unknown,
  ): Promise<void> {
    return this.actualizarEn(declaracion, subId, body, padreId);
  }

  bajaSub(
    declaracion: Declaracion,
    padreId: number,
    subId: number,
    body?: unknown,
  ): Promise<void> {
    return this.bajaEn(declaracion, subId, body, padreId);
  }
}
