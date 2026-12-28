import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Cada cuánto se revisa si la sesión ya venció. */
export const REVISAR_CADA_MS = 30_000;
/** Con clics o teclas se pide un token nuevo como máximo cada 5 minutos. */
export const RENOVAR_CADA_MS = 5 * 60_000;

const EVENTOS_ACTIVIDAD = ['click', 'keydown'] as const;

/**
 * Sesión por inactividad, como el sistema anterior: la sesión dura 2 horas (configurable
 * en el API) y cada petición o actividad del usuario vuelve a contar el plazo. Si vence,
 * se cierra la sesión y se manda al login con el aviso de inactividad.
 */
@Injectable({ providedIn: 'root' })
export class SesionInactividadService {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private intervalo?: ReturnType<typeof setInterval>;
  private ultimaRenovacion = 0;

  iniciar(): void {
    if (this.intervalo) return;
    this.ultimaRenovacion = Date.now();
    for (const e of EVENTOS_ACTIVIDAD) {
      document.addEventListener(e, this.alActuar, { capture: true, passive: true });
    }
    document.addEventListener('visibilitychange', this.revisar);
    this.intervalo = setInterval(this.revisar, REVISAR_CADA_MS);
  }

  detener(): void {
    if (!this.intervalo) return;
    clearInterval(this.intervalo);
    this.intervalo = undefined;
    for (const e of EVENTOS_ACTIVIDAD) {
      document.removeEventListener(e, this.alActuar, { capture: true });
    }
    document.removeEventListener('visibilitychange', this.revisar);
  }

  // Llenar un formulario largo sin guardar también cuenta como actividad.
  private readonly alActuar = (): void => {
    if (this.revisar()) return;
    const ahora = Date.now();
    if (ahora - this.ultimaRenovacion < RENOVAR_CADA_MS) return;
    this.ultimaRenovacion = ahora;
    this.auth.renovar().subscribe({ error: () => undefined });
  };

  /** Cierra la sesión si el token ya venció; devuelve true si la cerró. */
  private readonly revisar = (): boolean => {
    if (!this.auth.haySesion || !this.auth.expirado) return false;
    this.detener();
    this.auth.logout();
    void this.router.navigate(['/login'], { queryParams: { motivo: 'inactividad' } });
    return true;
  };
}
