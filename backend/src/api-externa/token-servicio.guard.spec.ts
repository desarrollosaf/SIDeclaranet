import {
  ServiceUnavailableException,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { TokenServicioGuard } from './token-servicio.guard';
import type { OauthService, TokenValido } from './pdn/oauth.service';

const TOKEN = 'x'.repeat(40);

const contexto = (authorization?: string) =>
  ({
    switchToHttp: () => ({
      getRequest: () => ({ headers: { authorization } }),
    }),
  }) as unknown as ExecutionContext;

const guard = (token: string, oauth: TokenValido | null = null) =>
  new TokenServicioGuard(
    { get: jest.fn().mockReturnValue(token) } as unknown as ConfigService,
    {
      validar: jest.fn().mockResolvedValue(oauth),
    } as unknown as OauthService,
  );

describe('TokenServicioGuard', () => {
  it('deja pasar con el token de servicio correcto', async () => {
    await expect(
      guard(TOKEN).canActivate(contexto(`Bearer ${TOKEN}`)),
    ).resolves.toBe(true);
  });

  it('deja pasar con un token OAuth con scope read (SIMCG, servidores-publicos)', async () => {
    await expect(
      guard(TOKEN, { usuarioId: '1', scopes: ['read'] }).canActivate(
        contexto('Bearer jwt.valido'),
      ),
    ).resolves.toBe(true);
  });

  it('401 sin token, con otro esquema, con token distinto o con OAuth sin scope read', async () => {
    for (const cabecera of [
      undefined,
      `Basic ${TOKEN}`,
      'Bearer otro',
      `Bearer ${TOKEN}x`,
    ]) {
      await expect(
        guard(TOKEN).canActivate(contexto(cabecera)),
      ).rejects.toThrow(UnauthorizedException);
    }
    await expect(
      guard(TOKEN, { usuarioId: '1', scopes: ['manage-order'] }).canActivate(
        contexto('Bearer jwt.valido'),
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('sin token fijo (o muy corto) esa vía está apagada, pero OAuth sigue', async () => {
    for (const fijo of ['', 'corto']) {
      await expect(
        guard(fijo, { usuarioId: '1', scopes: ['read'] }).canActivate(
          contexto('Bearer jwt.valido'),
        ),
      ).resolves.toBe(true);
      for (const cabecera of [
        undefined,
        '',
        'Bearer ',
        'Bearer undefined',
        'Bearer corto',
        'Bearer jwt.invalido',
      ]) {
        await expect(
          guard(fijo).canActivate(contexto(cabecera)),
        ).rejects.toThrow(UnauthorizedException);
      }
    }
  });

  it('503 si no se puede validar el token OAuth por una falla de la base', async () => {
    const caido = new TokenServicioGuard(
      { get: jest.fn().mockReturnValue('') } as unknown as ConfigService,
      {
        validar: jest.fn().mockRejectedValue(new Error('base caída')),
      } as unknown as OauthService,
    );
    await expect(
      caido.canActivate(contexto('Bearer jwt.valido')),
    ).rejects.toThrow(ServiceUnavailableException);
  });
});
