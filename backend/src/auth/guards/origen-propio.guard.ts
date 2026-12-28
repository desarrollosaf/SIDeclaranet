import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

/**
 * Protección CSRF: la sesión va en una cookie que el navegador manda sola, así que se exige
 * la cabecera propia X-Declaranet. Un sitio ajeno no puede mandarla sin preflight y CORS está
 * apagado; si se usa CORS_ORIGENES, esos orígenes son de confianza.
 */
@Injectable()
export class OrigenPropioGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { headers } = context.switchToHttp().getRequest<Request>();
    if (headers['x-declaranet'] !== '1') {
      throw new ForbiddenException('Solicitud no permitida');
    }
    return true;
  }
}
