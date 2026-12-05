import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos } from '../catalogos';

export interface DatosSeccion {
  /** Registros vigentes en camelCase (0 o 1 en secciones únicas). */
  registros: Record<string, unknown>[];
  catalogos: Catalogos;
  /** Datos de solo lectura que la pantalla muestra junto al formulario. */
  fijos?: Record<string, string | null>;
}

// Un manejador por sección. El body llega genérico: cada manejador lo valida con su DTO.
// Las secciones únicas implementan guardar; las múltiples crear, actualizar y baja.
export interface ManejadorSeccion {
  readonly clave: SeccionClave;
  obtener(declaracion: Declaracion): Promise<DatosSeccion>;
  guardar?(declaracion: Declaracion, body: unknown): Promise<void>;
  crear?(declaracion: Declaracion, body: unknown): Promise<void>;
  actualizar?(
    declaracion: Declaracion,
    registroId: number,
    body: unknown,
  ): Promise<void>;
  baja?(declaracion: Declaracion, registroId: number): Promise<void>;
  /** true si la sección ya tiene datos capturados (los registros en baja no cuentan). */
  tieneDatos(declaracion: Declaracion): Promise<boolean>;
}
