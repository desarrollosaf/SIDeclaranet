import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Sesiones cerradas con «Cerrar sesión» (sid -> hasta cuándo recordarlo, en ms). Vive en
 * la memoria del proceso: al reiniciar el backend se olvida, y con varias instancias
 * habría que pasarlo a la base.
 */
@Injectable()
export class SesionesCerradasService {
  private readonly cerradas = new Map<string, number>();

  constructor(private readonly config: ConfigService) {}

  cerrar(sid: string): void {
    const ahora = Date.now();
    for (const [otro, vence] of this.cerradas) {
      if (vence <= ahora) this.cerradas.delete(otro);
    }
    // Un token cerrado ya no se renueva: pasado su plazo no hace falta recordarlo.
    const segundos =
      this.config.get<number>('auth.jwtExpiresInSeconds') ?? 7200;
    this.cerradas.set(sid, ahora + segundos * 1000);
  }

  estaCerrada(sid: string): boolean {
    return this.cerradas.has(sid);
  }

  get tamano(): number {
    return this.cerradas.size;
  }
}
