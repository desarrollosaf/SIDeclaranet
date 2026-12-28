import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'crypto';
import type { Request } from 'express';
import { OauthService, TokenValido } from './pdn/oauth.service';

/** Largo mínimo del token para que la API se active (evita tokens triviales). */
export const LARGO_MINIMO_TOKEN = 32;

const resumen = (texto: string) => createHash('sha256').update(texto).digest();

/**
 * API para otros sistemas (servidores-publicos, SIMCG). Acepta dos formas de autenticación,
 * las dos como en el Declaranet anterior:
 *  - `Authorization: Bearer <API_SERVICIO_TOKEN>`: token de servicio fijo. Sin él configurado
 *    (o si es muy corto) solo esta vía queda apagada (nunca abierta); la de OAuth sigue.
 *    La comparación es en tiempo constante.
 *  - `Authorization: Bearer <token OAuth con scope read>`: el que ya usan SIMCG y
 *    servidores-publicos (grant password en /oauth/token). El viejo protegía get_file con
 *    `auth:api` + `scope:read`, así que esto conserva su comportamiento sin tocar esos sistemas.
 */
@Injectable()
export class TokenServicioGuard implements CanActivate {
  constructor(
    private readonly config: ConfigService,
    private readonly oauth: OauthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const esperado = this.config.get<string>('apiServicio.token') ?? '';
    const req = context.switchToHttp().getRequest<Request>();
    const autorizacion = req.headers.authorization ?? '';
    const [esquema, recibido] = autorizacion.split(' ');

    // 1) Token de servicio fijo.
    if (
      esperado.length >= LARGO_MINIMO_TOKEN &&
      esquema === 'Bearer' &&
      recibido &&
      timingSafeEqual(resumen(recibido), resumen(esperado))
    ) {
      return true;
    }

    // 2) Token OAuth con scope read (SIMCG, servidores-publicos).
    let token: TokenValido | null;
    try {
      token = await this.oauth.validar(autorizacion);
    } catch {
      // La base no respondió (ya quedó registrado en OauthService).
      throw new ServiceUnavailableException(
        'Servicio no disponible por el momento',
      );
    }
    if (
      token &&
      (token.scopes.includes('read') || token.scopes.includes('*'))
    ) {
      return true;
    }

    throw new UnauthorizedException('Token no válido');
  }
}
