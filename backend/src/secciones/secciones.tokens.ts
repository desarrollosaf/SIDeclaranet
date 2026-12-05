// Token de inyección: arreglo con los manejadores de sección registrados.
export const MANEJADORES_SECCIONES = Symbol('MANEJADORES_SECCIONES');
// Token: manejadores de listas anidadas dentro de un registro (clave/sub).
export const MANEJADORES_SUBLISTAS = Symbol('MANEJADORES_SUBLISTAS');
// Token: lista blanca de catálogos dependientes (GET /catalogos/:nombre?padre=).
export const CATALOGOS_DEPENDIENTES = Symbol('CATALOGOS_DEPENDIENTES');
