import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { createSign, generateKeyPairSync } from 'crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import type { BdPdnService } from './bd-pdn.service';
import type { Fila } from './modelo';
import { OauthService } from './oauth.service';

const par = () =>
  generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

describe('OauthService.validar', () => {
  const llaves = par();
  const otras = par();
  let carpeta: string;

  beforeAll(() => {
    carpeta = mkdtempSync(join(tmpdir(), 'oauth-prueba-'));
    writeFileSync(join(carpeta, 'publica.key'), llaves.publicKey);
  });
  afterAll(() => rmSync(carpeta, { recursive: true, force: true }));
  afterEach(() => jest.restoreAllMocks());

  const ahora = () => Math.floor(Date.now() / 1000);

  function token(cambios: object = {}, privada = llaves.privateKey): string {
    const b64 = (x: object) =>
      Buffer.from(JSON.stringify(x)).toString('base64url');
    const cuerpo = `${b64({ typ: 'JWT', alg: 'RS256' })}.${b64({
      jti: 'abc',
      sub: '7',
      nbf: ahora() - 10,
      exp: ahora() + 300,
      scopes: ['read'],
      ...cambios,
    })}`;
    const firma = createSign('RSA-SHA256').update(cuerpo).sign(privada);
    return `${cuerpo}.${firma.toString('base64url')}`;
  }

  function crear(consulta: jest.Mock) {
    return new OauthService(
      { consulta } as unknown as BdPdnService,
      {
        get: jest.fn().mockReturnValue(join(carpeta, 'publica.key')),
      } as unknown as ConfigService,
    );
  }

  const base = (acceso: Fila) =>
    jest.fn((_conexion: string, sql: string) =>
      Promise.resolve(
        sql.includes('oauth_access_tokens') ? [acceso] : [{ id: 7 }],
      ),
    );

  it('acepta un token válido', async () => {
    const consulta = base({ revoked: 0, cliente_revocado: 0 });
    await expect(crear(consulta).validar(`Bearer ${token()}`)).resolves.toEqual(
      { usuarioId: '7', scopes: ['read'] },
    );
  });

  it('rechaza el token revocado o de un cliente revocado', async () => {
    for (const acceso of [
      { revoked: 1, cliente_revocado: 0 },
      { revoked: 0, cliente_revocado: 1 },
    ]) {
      await expect(
        crear(base(acceso)).validar(`Bearer ${token()}`),
      ).resolves.toBeNull();
    }
  });

  it('rechaza sin consultar la base: firma mala, vencido, sin jti o sub, basura', async () => {
    const consulta = jest.fn();
    const servicio = crear(consulta);
    for (const malo of [
      token({}, otras.privateKey),
      token({ exp: ahora() - 1 }),
      token({ nbf: ahora() + 60 }),
      token({ jti: undefined }),
      token({ sub: undefined }),
      token({ jti: { a: 1 } }),
      'a.b.c',
      'sin-puntos',
    ]) {
      await expect(servicio.validar(`Bearer ${malo}`)).resolves.toBeNull();
    }
    expect(consulta).not.toHaveBeenCalled();
  });

  it('si la base falla relanza el error y registra solo el código', async () => {
    const log = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    const jwt = token();
    const falla = Object.assign(new Error(`sin conexión ${jwt}`), {
      code: 'ECONNREFUSED',
    });
    const servicio = crear(jest.fn().mockRejectedValue(falla));

    await expect(servicio.validar(`Bearer ${jwt}`)).rejects.toBe(falla);
    expect(log.mock.calls).toEqual([
      ['OAuth: error al consultar la base: ECONNREFUSED'],
    ]);
  });
});
