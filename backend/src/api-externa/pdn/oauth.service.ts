import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { createSign, createVerify, randomBytes, timingSafeEqual } from 'crypto';
import { readFileSync } from 'fs';
import { BdPdnService } from './bd-pdn.service';
import { cadena } from './php';

/** Respuesta de /oauth/token como la daba Passport 7 (league/oauth2-server). */
export interface RespuestaOauth {
  estado: number;
  cuerpo: Record<string, unknown>;
}

const errorOauth = (
  estado: number,
  error: string,
  descripcion: string,
  hint?: string,
): RespuestaOauth => ({
  estado,
  cuerpo: {
    error,
    error_description: descripcion,
    ...(hint !== undefined ? { hint } : {}),
    message: descripcion,
  },
});

const CLIENTE_INVALIDO = errorOauth(
  401,
  'invalid_client',
  'Client authentication failed',
);
const CREDENCIALES_INVALIDAS = errorOauth(
  401,
  'invalid_credentials',
  'The user credentials were incorrect.',
);
const GRANT_NO_SOPORTADO = errorOauth(
  400,
  'unsupported_grant_type',
  'The authorization grant type is not supported by the authorization server.',
  'Check that all required parameters have been provided',
);
const SCOPES = ['manage-order', 'read'];
const VIGENCIA_SEGUNDOS = 300; // Passport::tokensExpireIn(5 minutos)

const b64url = (b: Buffer | string) => Buffer.from(b).toString('base64url');
const iguales = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Token ya validado: usuario y scopes. */
export interface TokenValido {
  usuarioId: string;
  scopes: string[];
}

/**
 * OAuth compatible con Laravel Passport 7 del Declaranet anterior: mismas tablas
 * (oauth_clients, oauth_access_tokens), mismo formato de token (JWT RS256 con jti) y mismas
 * llaves (OAUTH_LLAVE_PRIVADA / OAUTH_LLAVE_PUBLICA = storage/oauth-*.key del sistema viejo),
 * así los tokens de uno sirven en el otro y la SESNA no nota el cambio.
 */
@Injectable()
export class OauthService {
  private readonly logger = new Logger(OauthService.name);

  constructor(
    private readonly bd: BdPdnService,
    private readonly config: ConfigService,
  ) {}

  private llave(tipo: 'privada' | 'publica'): string | null {
    const ruta = this.config.get<string>(
      tipo === 'privada' ? 'OAUTH_LLAVE_PRIVADA' : 'OAUTH_LLAVE_PUBLICA',
    );
    if (!ruta) return null;
    try {
      return readFileSync(ruta, 'utf8');
    } catch {
      this.logger.error(`No se pudo leer la llave OAuth ${tipo}`);
      return null;
    }
  }

  /** POST /oauth/token (solo grant password, el que usa la SESNA con scope read). */
  async token(p: Record<string, unknown>): Promise<RespuestaOauth> {
    const txt = (k: string) => (typeof p[k] === 'string' ? p[k] : '');
    const grant = txt('grant_type');
    if (
      ![
        'password',
        'client_credentials',
        'refresh_token',
        'authorization_code',
      ].includes(grant)
    ) {
      return GRANT_NO_SOPORTADO;
    }
    const [cliente] = await this.bd.consulta(
      'mysql',
      'select * from `oauth_clients` where `id` = ? limit 1',
      [txt('client_id')],
    );
    if (
      !cliente ||
      Number(cliente.revoked) === 1 ||
      typeof cliente.secret !== 'string' ||
      !iguales(cliente.secret, txt('client_secret'))
    ) {
      return CLIENTE_INVALIDO;
    }
    if (grant !== 'password' || Number(cliente.password_client) !== 1) {
      // Passport tiene otros grants; la API PDN solo acepta tokens con usuario (password).
      return errorOauth(
        400,
        'unauthorized_client',
        'The authenticated client is not authorized to use this authorization grant type.',
      );
    }
    if (!txt('username')) {
      return errorOauth(
        400,
        'invalid_request',
        'The request is missing a required parameter, includes an invalid parameter value, includes a parameter more than once, or is otherwise malformed.',
        'Check the `username` parameter',
      );
    }
    if (!txt('password')) {
      return errorOauth(
        400,
        'invalid_request',
        'The request is missing a required parameter, includes an invalid parameter value, includes a parameter more than once, or is otherwise malformed.',
        'Check the `password` parameter',
      );
    }
    const scopes = txt('scope')
      .split(' ')
      .filter((s) => s !== '');
    const malo = scopes.find((s) => !SCOPES.includes(s));
    if (malo !== undefined) {
      return errorOauth(
        400,
        'invalid_scope',
        'The requested scope is invalid, unknown, or malformed',
        `Check the \`${malo}\` scope`,
      );
    }
    const [usuario] = await this.bd.consulta(
      'mysql2',
      'select `id`, `password` from `users` where `email` = ? limit 1',
      [txt('username')],
    );
    if (
      !usuario ||
      typeof usuario.password !== 'string' ||
      !(await bcrypt.compare(
        txt('password'),
        usuario.password.replace(/^\$2y\$/, '$2b$'),
      ))
    ) {
      return CREDENCIALES_INVALIDAS;
    }
    const privada = this.llave('privada');
    if (!privada)
      return errorOauth(
        500,
        'server_error',
        'The authorization server encountered an unexpected condition which prevented it from fulfilling the request.',
      );

    const jti = randomBytes(40).toString('hex');
    const ahora = Math.floor(Date.now() / 1000);
    await this.bd.consulta(
      'mysql',
      'insert into `oauth_access_tokens` (`id`, `user_id`, `client_id`, `scopes`, `revoked`, `created_at`, `updated_at`, `expires_at`) values (?, ?, ?, ?, 0, now(), now(), date_add(now(), interval ? second))',
      [jti, usuario.id, cliente.id, JSON.stringify(scopes), VIGENCIA_SEGUNDOS],
    );
    const refresco = randomBytes(40).toString('hex');
    await this.bd.consulta(
      'mysql',
      'insert into `oauth_refresh_tokens` (`id`, `access_token_id`, `revoked`, `expires_at`) values (?, ?, 0, date_add(now(), interval 1 day))',
      [refresco, jti],
    );
    const cabecera = b64url(JSON.stringify({ typ: 'JWT', alg: 'RS256', jti }));
    const datos = b64url(
      JSON.stringify({
        aud: cadena(cliente.id),
        jti,
        iat: ahora,
        nbf: ahora,
        exp: ahora + VIGENCIA_SEGUNDOS,
        sub: cadena(usuario.id),
        scopes,
      }),
    );
    const firma = createSign('RSA-SHA256')
      .update(`${cabecera}.${datos}`)
      .sign(privada);
    return {
      estado: 200,
      cuerpo: {
        token_type: 'Bearer',
        expires_in: VIGENCIA_SEGUNDOS,
        access_token: `${cabecera}.${datos}.${b64url(firma)}`,
        refresh_token: refresco,
      },
    };
  }

  /**
   * Guard auth:api de Passport: firma, vigencia, no revocado, usuario y cliente vivos.
   * Devuelve null si el token no vale; si falla la base, lanza el error (no es culpa del token).
   */
  async validar(autorizacion: string | undefined): Promise<TokenValido | null> {
    const m = /^Bearer\s+(.+)$/i.exec(autorizacion ?? '');
    const publica = this.llave('publica');
    if (!m || !publica) return null;
    const partes = m[1].trim().split('.');
    if (partes.length !== 3) return null;
    let datos: {
      jti: string;
      exp: number;
      nbf: number;
      sub: string;
      scopes: string[];
    };
    try {
      const ok = createVerify('RSA-SHA256')
        .update(`${partes[0]}.${partes[1]}`)
        .verify(publica, Buffer.from(partes[2], 'base64url'));
      if (!ok) return null;
      datos = JSON.parse(
        Buffer.from(partes[1], 'base64url').toString('utf8'),
      ) as typeof datos;
      const ahora = Math.floor(Date.now() / 1000);
      if (datos.exp < ahora || datos.nbf > ahora) return null;
      // Sin jti o sub no se consulta: llegarían a la base como undefined.
      if (
        ![datos.jti, datos.sub].every((x) => /^(string|number)$/.test(typeof x))
      )
        return null;
    } catch {
      return null;
    }
    try {
      const [fila] = await this.bd.consulta(
        'mysql',
        'select t.`revoked`, c.`revoked` as cliente_revocado from `oauth_access_tokens` t join `oauth_clients` c on c.`id` = t.`client_id` where t.`id` = ? limit 1',
        [datos.jti],
      );
      if (
        !fila ||
        Number(fila.revoked) === 1 ||
        Number(fila.cliente_revocado) === 1
      )
        return null;
      const [usuario] = await this.bd.consulta(
        'mysql2',
        'select `id` from `users` where `id` = ? limit 1',
        [datos.sub],
      );
      if (!usuario) return null;
      return { usuarioId: datos.sub, scopes: datos.scopes ?? [] };
    } catch (e) {
      // Solo el código: el mensaje podría llevar datos o el token.
      const { code, name } = (e ?? {}) as { code?: string; name?: string };
      this.logger.error(
        `OAuth: error al consultar la base: ${code ?? name ?? 'desconocido'}`,
      );
      throw e;
    }
  }
}
