import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { randomBytes } from 'node:crypto';

export const VIGENCIA_TOKEN_MS = 7 * 60_000;
const INTERVALO_LIMPIEZA_MS = 60_000;
// Tope de enlaces vigentes para que no se pueda crecer el mapa sin límite.
const MAX_TOKENS = 20_000;

export interface DatosToken {
  declaracionId: number;
  servidorPublicoId: number;
  expira: number;
}

/**
 * Enlaces temporales de la solicitud de declaración, en memoria (vigencia de 7 minutos).
 * NOTA: con varias instancias del backend cada una tendría su propio mapa; en ese caso
 * este almacén debe moverse a Redis o a la base de datos.
 */
@Injectable()
export class AlmacenTokensService implements OnModuleInit, OnModuleDestroy {
  private readonly tokens = new Map<string, DatosToken>();
  private temporizador?: NodeJS.Timeout;

  onModuleInit(): void {
    this.temporizador = setInterval(
      () => this.limpiar(),
      INTERVALO_LIMPIEZA_MS,
    );
    this.temporizador.unref();
  }

  onModuleDestroy(): void {
    if (this.temporizador) clearInterval(this.temporizador);
  }

  /** Crea un token aleatorio (256 bits, base64url) ligado a la declaración. */
  crear(
    declaracionId: number,
    servidorPublicoId: number,
    ahora = Date.now(),
  ): string {
    if (this.tokens.size >= MAX_TOKENS) {
      this.limpiar(ahora);
      if (this.tokens.size >= MAX_TOKENS) {
        const primero = this.tokens.keys().next().value;
        if (primero !== undefined) this.tokens.delete(primero);
      }
    }
    const token = randomBytes(32).toString('base64url');
    this.tokens.set(token, {
      declaracionId,
      servidorPublicoId,
      expira: ahora + VIGENCIA_TOKEN_MS,
    });
    return token;
  }

  /** Devuelve los datos del token o `undefined` si no existe o ya caducó. */
  obtener(token: string, ahora = Date.now()): DatosToken | undefined {
    const datos = this.tokens.get(token);
    if (!datos) return undefined;
    if (datos.expira <= ahora) {
      this.tokens.delete(token);
      return undefined;
    }
    return datos;
  }

  limpiar(ahora = Date.now()): void {
    for (const [token, datos] of this.tokens) {
      if (datos.expira <= ahora) this.tokens.delete(token);
    }
  }
}
