import { Injectable, computed, inject, signal } from '@angular/core';
import {
  DeclaracionResumen,
  DeclaracionesService,
} from '../../core/services/declaraciones.service';
import { SeccionMenu, SeccionesService } from '../../core/services/secciones.service';

/** Estado compartido de una declaración abierta (lo provee el marco y lo usan sus hijos). */
@Injectable()
export class DeclaracionEstado {
  private readonly declaraciones = inject(DeclaracionesService);
  private readonly seccionesService = inject(SeccionesService);

  readonly declaracionId = signal<number | null>(null);
  readonly resumen = signal<DeclaracionResumen | null>(null);
  readonly secciones = signal<SeccionMenu[]>([]);
  readonly cargando = signal(false);
  readonly error = signal(false);

  readonly visibles = computed(() => this.secciones().filter((s) => s.visible));

  /** Secciones visibles ya atendidas (capturadas o marcadas «ninguno»). */
  readonly avance = computed(() => {
    const visibles = this.visibles();
    return {
      hechas: visibles.filter((s) => s.estado !== 'pendiente').length,
      total: visibles.length,
    };
  });

  readonly obligatoriasPendientes = computed(() =>
    this.visibles().filter((s) => s.obligatoria && s.estado === 'pendiente'),
  );

  /** Primera sección visible pendiente y disponible; si no hay, la primera disponible. */
  readonly primeraPendiente = computed(() => {
    const disponibles = this.visibles().filter((s) => s.disponible);
    return disponibles.find((s) => s.estado === 'pendiente') ?? disponibles[0] ?? null;
  });

  iniciar(id: number): void {
    if (this.declaracionId() === id && !this.error()) return;
    this.declaracionId.set(id);
    this.resumen.set(null);
    this.secciones.set([]);
    this.error.set(false);
    this.cargando.set(true);
    this.declaraciones.resumen(id).subscribe({
      next: (resumen) => this.resumen.set(resumen),
      error: () => this.error.set(true),
    });
    this.recargarSecciones();
  }

  recargarSecciones(): void {
    const id = this.declaracionId();
    if (id === null) return;
    this.seccionesService.listar(id).subscribe({
      next: (secciones) => {
        this.secciones.set(secciones);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.error.set(true);
      },
    });
  }

  /** Siguiente sección visible y disponible después de `clave`, o null si es la última. */
  siguiente(clave: string): SeccionMenu | null {
    const visibles = this.visibles();
    const indice = visibles.findIndex((s) => s.clave === clave);
    if (indice < 0) return null;
    return visibles.slice(indice + 1).find((s) => s.disponible) ?? null;
  }

  /** Sección visible y disponible anterior a `clave`, o null si es la primera. */
  anterior(clave: string): SeccionMenu | null {
    const visibles = this.visibles();
    const indice = visibles.findIndex((s) => s.clave === clave);
    if (indice <= 0) return null;
    return (
      visibles
        .slice(0, indice)
        .reverse()
        .find((s) => s.disponible) ?? null
    );
  }
}
