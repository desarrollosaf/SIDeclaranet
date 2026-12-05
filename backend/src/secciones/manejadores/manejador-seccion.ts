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
  /** `body` = { motivoBajaId?, motivoBaja? } (obligatorio si el registro ya se envió). */
  baja?(
    declaracion: Declaracion,
    registroId: number,
    body?: unknown,
  ): Promise<void>;
  /** true si el registro vigente existe en la declaración (para validar al padre de una sublista). */
  existeRegistro?(
    declaracion: Declaracion,
    registroId: number,
  ): Promise<boolean>;
  /** true si la sección ya tiene datos capturados (los registros en baja no cuentan). */
  tieneDatos(declaracion: Declaracion): Promise<boolean>;
}

// Lista anidada dentro de un registro de una sección múltiple (p. ej. empleos de la pareja).
// Se registra por clave de sección + `sub`. Todo se filtra por la declaración y por el padre.
export interface ManejadorSubLista {
  readonly clave: SeccionClave;
  /** Segmento de la URL: .../secciones/:clave/:registroId/:sub */
  readonly sub: string;
  obtenerSub(declaracion: Declaracion, padreId: number): Promise<DatosSeccion>;
  crearSub(
    declaracion: Declaracion,
    padreId: number,
    body: unknown,
  ): Promise<void>;
  actualizarSub(
    declaracion: Declaracion,
    padreId: number,
    subId: number,
    body: unknown,
  ): Promise<void>;
  bajaSub(
    declaracion: Declaracion,
    padreId: number,
    subId: number,
    body?: unknown,
  ): Promise<void>;
}
