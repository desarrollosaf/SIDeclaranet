import {
  HttpException,
  HttpStatus,
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const MENSAJE_LIMITE =
  'Demasiados intentos. Espera unos minutos e intenta de nuevo.';

// Tope de claves guardadas para que un atacante no pueda hacer crecer el mapa sin límite.
const MAX_CLAVES = 50_000;
const INTERVALO_LIMPIEZA_MS = 60_000;

/**
 * Límite de intentos fallidos de inicio de sesión, en memoria: por IP y por correo.
 * Con MAX fallos dentro de la ventana, el siguiente intento responde 429 hasta que
 * los fallos viejos salgan de la ventana. Un inicio de sesión correcto limpia el
 * contador del correo (el de la IP no, para que una cuenta propia no sirva de reinicio).
 */
@Injectable()
export class LimiteIntentosService implements OnModuleInit, OnModuleDestroy {
  private readonly fallos = new Map<string, number[]>();
  private temporizador?: NodeJS.Timeout;
  readonly maxIntentos: number;
  // Toda la oficina sale por la misma IP: su tope es mucho más alto (solo frena un ataque
  // masivo); el límite que manda en la práctica es el del correo o cuenta.
  readonly maxIntentosIp: number;
  readonly ventanaMs: number;

  constructor(config: ConfigService) {
    this.maxIntentos = this.entero(config.get('LOGIN_MAX_INTENTOS'), 5);
    this.maxIntentosIp = this.entero(config.get('LOGIN_MAX_INTENTOS_IP'), 1000);
    this.ventanaMs =
      this.entero(config.get('LOGIN_VENTANA_MINUTOS'), 15) * 60_000;
  }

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

  /** Lanza 429 si la IP o el correo ya agotaron sus intentos. */
  verificar(ip: string | undefined, email: string, ahora = Date.now()): void {
    for (const clave of this.claves(ip, email)) {
      const tope = clave.startsWith('i:')
        ? this.maxIntentosIp
        : this.maxIntentos;
      if (this.vigentes(clave, ahora).length >= tope) {
        throw new HttpException(MENSAJE_LIMITE, HttpStatus.TOO_MANY_REQUESTS);
      }
    }
  }

  registrarFallo(ip: string | undefined, email: string, ahora = Date.now()) {
    for (const clave of this.claves(ip, email)) {
      const lista = this.vigentes(clave, ahora);
      lista.push(ahora);
      if (!this.fallos.has(clave) && this.fallos.size >= MAX_CLAVES) {
        this.limpiar(ahora);
        // Si sigue lleno, se descarta la clave más antigua.
        if (this.fallos.size >= MAX_CLAVES) {
          const primera = this.fallos.keys().next().value;
          if (primera !== undefined) this.fallos.delete(primera);
        }
      }
      this.fallos.set(clave, lista);
    }
  }

  /**
   * Verifica y cuenta el intento en el mismo paso, sin `await` en medio: así las peticiones
   * simultáneas no pasan todas antes de que se registre el primer fallo. Devuelve `liberar()`,
   * que descuenta ese intento (y solo ese) cuando resulta que no debía contar.
   */
  reservar(
    ip: string | undefined,
    email: string,
    ahora = Date.now(),
  ): () => void {
    this.verificar(ip, email, ahora);
    this.registrarFallo(ip, email, ahora);
    let liberado = false;
    return () => {
      if (liberado) return;
      liberado = true;
      for (const clave of this.claves(ip, email)) {
        const lista = this.fallos.get(clave);
        const i = lista ? lista.lastIndexOf(ahora) : -1;
        if (!lista || i < 0) continue;
        lista.splice(i, 1);
        if (lista.length === 0) this.fallos.delete(clave);
      }
    };
  }

  /** Inicio de sesión correcto: se olvidan los fallos del correo. */
  reiniciar(email: string): void {
    this.fallos.delete(this.claveEmail(email));
  }

  /** Quita los fallos fuera de la ventana y las claves que quedaron vacías. */
  limpiar(ahora = Date.now()): void {
    for (const [clave, lista] of this.fallos) {
      const vigentes = lista.filter((t) => ahora - t < this.ventanaMs);
      if (vigentes.length === 0) this.fallos.delete(clave);
      else if (vigentes.length !== lista.length)
        this.fallos.set(clave, vigentes);
    }
  }

  /** Para pruebas: cantidad de claves guardadas. */
  get tamano(): number {
    return this.fallos.size;
  }

  private vigentes(clave: string, ahora: number): number[] {
    return (this.fallos.get(clave) ?? []).filter(
      (t) => ahora - t < this.ventanaMs,
    );
  }

  private claveEmail(email: string): string {
    return `e:${email.trim().toLowerCase()}`;
  }

  private claves(ip: string | undefined, email: string): string[] {
    const claves = [this.claveEmail(email)];
    if (ip) claves.push(`i:${ip}`);
    return claves;
  }

  private entero(valor: unknown, defecto: number): number {
    const n =
      typeof valor === 'number' || typeof valor === 'string'
        ? parseInt(String(valor), 10)
        : NaN;
    return Number.isNaN(n) || n < 1 ? defecto : n;
  }
}
