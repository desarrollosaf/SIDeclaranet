// Única fuente de verdad de qué rol ve qué sección. Los nombres de rol son
// los de la tabla roles de la base cddiputados (compartida con SIMCG y Declaranet).
export const ROL_ADMINISTRADOR = 'Administrador';

export type Seccion = 'inicio';

// Los declarantes no tienen rol: el inicio lo ve cualquier usuario autenticado.
// Los módulos administrativos (por rol) se agregan después.
export function puedeVer(_roles: readonly string[] | null | undefined, seccion: Seccion): boolean {
  return seccion === 'inicio';
}
