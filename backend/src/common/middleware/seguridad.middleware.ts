import type { NextFunction, Request, Response } from 'express';

/**
 * Cabeceras de seguridad para las respuestas del API. Todas salen con
 * Cache-Control: no-store (nada queda en el disco del navegador); un controlador que
 * fije el suyo después lo sobrescribe.
 */
export function seguridadMiddleware(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Cache-Control', 'no-store');
  next();
}
