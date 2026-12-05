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

/** Largo mínimo del token para que la API se active (evita tokens triviales). */
export const LARGO_MINIMO_TOKEN = 32;

const resumen = (texto: string) => createHash('sha256').update(texto).digest();

/**
 * API para otros sistemas (servidores-publicos, SIMCG): exige
 * `Authorization: Bearer <API_SERVICIO_TOKEN>`. Sin token configurado la API queda
 * apagada (nunca abierta). La comparación es en tiempo constante.
 */
@Injectable()
export class TokenServicioGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const esperado = this.config.get<string>('apiServicio.token') ?? '';
    if (esperado.length < LARGO_MINIMO_TOKEN) {
      throw new ServiceUnavailableException('API no disponible');
    }
    const req = context.switchToHttp().getRequest<Request>();
    const [esquema, recibido] = (req.headers.authorization ?? '').split(' ');
    if (
      esquema !== 'Bearer' ||
      !recibido ||
      !timingSafeEqual(resumen(recibido), resumen(esperado))
    ) {
      throw new UnauthorizedException('Token no válido');
    }
    return true;
  }
}
