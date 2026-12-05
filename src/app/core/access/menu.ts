import type { NombreIcono } from '../../shared/icono/icono';
import { Seccion, puedeVer } from './acceso-por-rol';

// Única fuente de verdad del menú lateral y del buscador global.
export interface MenuHoja {
  etiqueta: string;
  ruta: string;
  seccion: Seccion;
  descripcion?: string;
  icono?: NombreIcono;
  /** Nombre corto para el menú colapsado (el buscador usa la etiqueta completa). */
  corto?: string;
}

export interface MenuGrupo {
  etiqueta: string;
  /** Nombre corto para el menú colapsado. */
  corto?: string;
  icono?: NombreIcono;
  hijos: MenuHoja[];
}

export type MenuEntrada = MenuHoja | MenuGrupo;

export function esGrupo(entrada: MenuEntrada): entrada is MenuGrupo {
  return 'hijos' in entrada;
}

export const MENU: readonly MenuEntrada[] = [
  { etiqueta: 'Inicio', corto: 'Inicio', ruta: '/home', icono: 'documento', seccion: 'inicio' },
  {
    etiqueta: 'Declaración de intereses',
    corto: 'Intereses',
    ruta: '/intereses',
    icono: 'documentoCheck',
    seccion: 'intereses',
  },
];

/** Menú visible para los roles dados; los grupos sin hijos permitidos se omiten. */
export function menuParaRoles(
  roles: readonly string[] | null | undefined,
  menu: readonly MenuEntrada[] = MENU,
): MenuEntrada[] {
  const resultado: MenuEntrada[] = [];
  for (const entrada of menu) {
    if (esGrupo(entrada)) {
      const hijos = entrada.hijos.filter((h) => puedeVer(roles, h.seccion));
      if (hijos.length) resultado.push({ ...entrada, hijos });
    } else if (puedeVer(roles, entrada.seccion)) {
      resultado.push(entrada);
    }
  }
  return resultado;
}

export interface MenuHojaConGrupo extends MenuHoja {
  grupo: string | null;
}

/** Lista plana de destinos (para el buscador global). */
export function aplanarMenu(entradas: readonly MenuEntrada[]): MenuHojaConGrupo[] {
  return entradas.flatMap((e): MenuHojaConGrupo[] =>
    esGrupo(e) ? e.hijos.map((h) => ({ ...h, grupo: e.etiqueta })) : [{ ...e, grupo: null }],
  );
}

/** Ruta del menú que mejor coincide con la URL (la más específica). */
export function rutaActiva(url: string, hojas: readonly MenuHoja[]): string | null {
  const path = url.split(/[?#]/)[0];
  let mejor: string | null = null;
  for (const { ruta } of hojas) {
    if ((path === ruta || path.startsWith(ruta + '/')) && (!mejor || ruta.length > mejor.length)) {
      mejor = ruta;
    }
  }
  return mejor;
}
