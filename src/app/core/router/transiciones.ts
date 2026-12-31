import { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';

/** Segmentos de la URL activa (sin query params), recorriendo el hijo primario de la ruta. */
export function segmentosDe(snapshot: ActivatedRouteSnapshot): string[] {
  const segmentos: string[] = [];
  let actual: ActivatedRouteSnapshot | null = snapshot.root;
  while (actual) {
    segmentos.push(...actual.url.map((s) => s.path));
    actual = actual.firstChild;
  }
  return segmentos;
}

/**
 * Una pantalla se identifica por grupo y hoja (p. ej. padron/servidores); los segmentos
 * siguientes son modales hijos (padron/servidores/12/editar).
 */
const pantallaDe = (segmentos: string[]) => segmentos.slice(0, 2).join('/');

/**
 * La transición de página solo aplica cuando cambia de pantalla o la vista flotante de las
 * pantallas de acceso (`?ver=`). Abrir o cerrar un modal hijo, o cambiar otros query params,
 * no la anima.
 */
export function debeOmitirTransicion(
  desde: string[],
  hacia: string[],
  verDesde?: string,
  verHacia?: string,
): boolean {
  return pantallaDe(desde) === pantallaDe(hacia) && verDesde === verHacia;
}

/** Para `withViewTransitions({ onViewTransitionCreated })`. */
export function alCrearTransicion({ from, to, transition }: ViewTransitionInfo): void {
  const omitir = debeOmitirTransicion(
    segmentosDe(from),
    segmentosDe(to),
    from.queryParams?.['ver'],
    to.queryParams?.['ver'],
  );
  if (omitir) transition.skipTransition();
}
