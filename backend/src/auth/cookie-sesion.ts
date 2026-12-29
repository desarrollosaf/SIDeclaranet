import type { CookieOptions, Request, Response } from 'express';

// La sesión viaja en una cookie HttpOnly: el JavaScript de la página no puede leer el token.
export const COOKIE_SESION = 'declaranet_sesion';
// Cabecera con el vencimiento (epoch en segundos); el front no puede leerlo del token.
export const CABECERA_SESION_VENCE = 'X-Sesion-Vence';

const opciones = (segura: boolean): CookieOptions => ({
  httpOnly: true,
  sameSite: 'strict',
  path: '/api',
  secure: segura,
});

// Sin maxAge ni expires: es cookie de sesión y se borra al cerrar el navegador. El plazo por
// inactividad lo manda el vencimiento del JWT.
export function ponerCookieSesion(
  res: Response,
  token: string,
  segura: boolean,
): void {
  res.cookie(COOKIE_SESION, token, opciones(segura));
}

export function quitarCookieSesion(res: Response, segura: boolean): void {
  res.clearCookie(COOKIE_SESION, opciones(segura));
}

export function leerCookieSesion(req: Request): string | null {
  for (const parte of (req.headers.cookie ?? '').split(';')) {
    const igual = parte.indexOf('=');
    if (igual < 0 || parte.slice(0, igual).trim() !== COOKIE_SESION) continue;
    // Un JWT no lleva comillas, espacios ni %: un valor raro fallará al verificarse.
    return parte.slice(igual + 1).trim() || null;
  }
  return null;
}
