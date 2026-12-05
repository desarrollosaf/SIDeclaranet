import type { Request } from 'express';
import type { JwtPayload } from '../auth/guards/jwt-auth.guard';

/** users.id del usuario de la sesión (lo puso JwtAuthGuard; nunca viene del cliente). */
export function usuarioDeSesion(req: Request): number {
  return (req['user'] as JwtPayload).sub;
}
