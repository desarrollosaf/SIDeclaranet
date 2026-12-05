import {
  ServiceUnavailableException,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { TokenServicioGuard } from './token-servicio.guard';

const TOKEN = 'x'.repeat(40);

const contexto = (authorization?: string) =>
  ({
    switchToHttp: () => ({
      getRequest: () => ({ headers: { authorization } }),
    }),
  }) as unknown as ExecutionContext;

const guard = (token: string) =>
  new TokenServicioGuard({
    get: jest.fn().mockReturnValue(token),
  } as unknown as ConfigService);

describe('TokenServicioGuard', () => {
  it('deja pasar con el token correcto', () => {
    expect(guard(TOKEN).canActivate(contexto(`Bearer ${TOKEN}`))).toBe(true);
  });

  it('401 sin token, con otro esquema o con token distinto', () => {
    for (const cabecera of [
      undefined,
      `Basic ${TOKEN}`,
      'Bearer otro',
      `Bearer ${TOKEN}x`,
    ]) {
      expect(() => guard(TOKEN).canActivate(contexto(cabecera))).toThrow(
        UnauthorizedException,
      );
    }
  });

  it('sin token configurado (o muy corto) la API está apagada, nunca abierta', () => {
    expect(() => guard('').canActivate(contexto('Bearer '))).toThrow(
      ServiceUnavailableException,
    );
    expect(() => guard('corto').canActivate(contexto('Bearer corto'))).toThrow(
      ServiceUnavailableException,
    );
  });
});
