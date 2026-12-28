import { Controller, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { OauthService, TokenValido } from './oauth.service';
import { paginaError } from './pagina-error';
import { PdnService } from './pdn.service';
import { PhpArray, Valor } from './php';

const LIMITE_POR_MINUTO = 60; // throttle:60,1 del grupo api de Laravel

/** expectsJson() de Laravel: petición AJAX o primer tipo aceptado con /json o +json. */
function quiereJson(req: Request): boolean {
  if (req.get('X-Requested-With') === 'XMLHttpRequest') return true;
  const tipos = (req.get('Accept') ?? '')
    .split(',')
    .map((t, i) => {
      const [tipo, ...ps] = t.trim().split(';');
      const q = ps.map((p) => p.trim()).find((p) => p.startsWith('q='));
      return { tipo, q: q ? Number(q.slice(2)) : 1, i };
    })
    .filter((t) => t.tipo !== '')
    .sort((a, b) => b.q - a.q || a.i - b.i);
  return tipos.length > 0 && /\/json|\+json/.test(tipos[0].tipo);
}

function aValor(x: unknown): Valor {
  if (Array.isArray(x)) return PhpArray.lista(x.map(aValor));
  if (x === undefined) return null;
  if (typeof x === 'object' && x !== null) {
    return PhpArray.de(Object.entries(x).map(([k, v]) => [k, aValor(v)]));
  }
  return x as Valor;
}

/**
 * API para la Plataforma Digital Nacional (SESNA), igual que en el Declaranet anterior:
 * POST /oauth/token (Passport, grant password) y POST /api/declaraciones (auth:api + scope read).
 */
@Controller()
export class PdnController {
  private readonly intentos = new Map<string, { inicio: number; n: number }>();

  constructor(
    private readonly pdn: PdnService,
    private readonly oauth: OauthService,
  ) {}

  /**
   * Límite de 60 peticiones por minuto por IP (throttle:60,1 del grupo `api` de Laravel, que
   * cubría tanto /oauth/token como /api/declaraciones). El contador es por IP y se comparte
   * entre las dos rutas, igual que en el sistema anterior.
   */
  private contar(ip: string): {
    bloqueado: boolean;
    retryAfter: number;
    restante: number;
  } {
    const ahora = Date.now();
    const reg = this.intentos.get(ip);
    const actual =
      !reg || ahora - reg.inicio >= 60_000 ? { inicio: ahora, n: 0 } : reg;
    actual.n++;
    this.intentos.set(ip, actual);
    return {
      bloqueado: actual.n > LIMITE_POR_MINUTO,
      retryAfter: Math.ceil((actual.inicio + 60_000 - ahora) / 1000),
      restante: Math.max(0, LIMITE_POR_MINUTO - actual.n),
    };
  }

  @Post('oauth/token')
  async token(@Req() req: Request, @Res() res: Response): Promise<void> {
    // Mismo límite por IP que /api/declaraciones (grupo `api` de Laravel).
    const limite = this.contar(req.ip ?? '');
    res.set('X-RateLimit-Limit', String(LIMITE_POR_MINUTO));
    res.set('X-RateLimit-Remaining', String(limite.restante));
    if (limite.bloqueado) {
      res
        .status(429)
        .set('Retry-After', String(limite.retryAfter))
        .set('Cache-Control', 'no-store')
        .json({ message: 'Too Many Attempts.' });
      return;
    }

    const r = await this.oauth.token({
      ...(req.query as object),
      ...((req.body as object) ?? {}),
    });
    res.status(r.estado).set('Cache-Control', 'no-store').json(r.cuerpo);
  }

  @Post('declaraciones')
  async declaraciones(
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const json = quiereJson(req);
    res.set('Access-Control-Allow-Origin', '*');
    const enviarJson = (estado: number, cuerpo: string) =>
      res.status(estado).type('application/json').send(cuerpo);

    // Límite de 60 peticiones por minuto por IP (antes de la autenticación, como en Laravel).
    const limite = this.contar(req.ip ?? '');
    if (limite.bloqueado) {
      res.set('Retry-After', String(limite.retryAfter));
      if (json)
        return void enviarJson(
          500,
          '{"code":"500","message":"Error inesperado 1"}',
        );
      return void res
        .status(429)
        .type('text/html')
        .send(paginaError(429, 'Too Many Requests'));
    }
    res.set('X-RateLimit-Limit', String(LIMITE_POR_MINUTO));
    res.set('X-RateLimit-Remaining', String(limite.restante));

    // La ruta vieja solo existía por HTTPS (nginx manda X-Forwarded-Proto).
    if (req.protocol !== 'https') {
      return void enviarJson(
        404,
        '{"code":"404","message":"Error inesperado"}',
      );
    }

    let token: TokenValido | null;
    try {
      token = await this.oauth.validar(req.get('Authorization'));
    } catch {
      return void enviarJson(
        500,
        '{"code":"500","message":"Error inesperado 1"}',
      );
    }
    if (!token) {
      if (json)
        return void enviarJson(
          500,
          '{"code":"500","message":"Error inesperado 1"}',
        );
      return void res.redirect(302, `https://${req.get('Host') ?? ''}/login`);
    }
    if (!token.scopes.includes('read') && !token.scopes.includes('*')) {
      return void enviarJson(
        403,
        '{"code":"403","message":"Error inesperado"}',
      );
    }

    const entrada = {
      ...(req.query as object),
      ...((req.body as object) ?? {}),
    } as Record<string, unknown>;
    const r = await this.pdn.exportar((n) => aValor(entrada[n]), json);
    if (r.html)
      return void res.status(r.estado).type('text/html').send(r.cuerpo);
    enviarJson(r.estado, r.cuerpo);
  }
}
