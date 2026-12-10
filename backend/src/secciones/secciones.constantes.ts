// Ids fijos de catálogos y valores que usan las secciones (tablas viejas de Declaranet).

// situaciones_personales.id con pareja: 2 casado(a), 5 concubinato, 6 sociedad de convivencia.
export const SITUACIONES_CON_PAREJA: readonly number[] = [2, 5, 6];

// situaciones_personales.id que piden régimen matrimonial: solo 2 casado(a), como el sistema viejo.
export const SITUACIONES_CON_REGIMEN: readonly number[] = [2];

// regimen_matrimoniales.id "otro" (pide especificar).
export const REGIMEN_OTRO = 3;

// Valor de domicilios.domiciliable_type: la cadena PHP de la clase del sistema viejo.
export const DOMICILIABLE_DECLARACION = 'App\\Declaracion';

// motivo_bajas.id "otro" (pide especificar el motivo).
export const MOTIVO_BAJA_OTRO = 4;

export const MENSAJE_SECCION_NO_ENCONTRADA = 'Sección no encontrada';
export const MENSAJE_SECCION_NO_DISPONIBLE = 'Sección no disponible todavía';
export const MENSAJE_REGISTRO_NO_ENCONTRADO = 'Registro no encontrado';
