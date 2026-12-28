import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Request, Response } from 'express';
import { AuthService } from '../auth.service';

export interface JwtPayload {
  sub: number;
  email: string;
  roles: string[];
  // Identifica el inicio de sesión; se conserva al renovar.
  sid: string;
  // Huella de la contraseña con la que se emitió.
  huella: string;
  iat?: number;
}

// Cabecera con el token renovado; el front la toma y reemplaza el suyo.
export const CABECERA_TOKEN_RENOVADO = 'X-Token-Renovado';
// Se renueva como máximo una vez por minuto para no firmar en cada petición.
const RENOVAR_TRAS_SEGUNDOS = 60;

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const authHeader = request.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7)
      : null;

    if (!token) {
      throw new UnauthorizedException('Token no proporcionado');
    }

    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.get<string>('auth.jwtSecret'),
      });
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }

    // Corte inmediato: se revalida en BD y se usan los roles actuales, no los del token.
    const roles = await this.authService.validarSesion(payload);
    request['user'] = { ...payload, roles };

    // Sesión por inactividad: cada petición vuelve a contar el plazo completo.
    const ahora = Math.floor(Date.now() / 1000);
    if (!payload.iat || ahora - payload.iat >= RENOVAR_TRAS_SEGUNDOS) {
      const nuevo = await this.authService.firmarToken({ ...payload, roles });
      context
        .switchToHttp()
        .getResponse<Response>()
        .setHeader(CABECERA_TOKEN_RENOVADO, nuevo);
    }
    return true;
  }
}
