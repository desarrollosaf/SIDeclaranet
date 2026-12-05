// Catálogos fijos de declaraciones (ids de las tablas viejas de Declaranet).

// estatus_declaraciones.id
export const ESTATUS = {
  INICIADA: 1,
  TERMINADA: 2,
  ENVIADA: 3,
} as const;

// declaraciones.tipo_movimiento_id (tabla tipo_movimientos_mcg)
export const TIPO_MOVIMIENTO = {
  INICIAL: 1,
  INICIAL_REINGRESO: 2,
  MODIFICACION: 3,
  CONCLUSION: 4,
  INTERESES: 5,
} as const;

// tipo_operacion de los registros de cada sección (la baja es lógica).
export const TIPO_OPERACION = {
  AGREGAR: 1,
  MODIFICAR: 2,
  SIN_CAMBIOS: 3,
  BAJA: 4,
} as const;
