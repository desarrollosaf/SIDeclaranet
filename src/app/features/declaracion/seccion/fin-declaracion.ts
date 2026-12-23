import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DeclaracionesService } from '../../../core/services/declaraciones.service';
import { ToastService } from '../../../core/services/toast.service';
import { Icono } from '../../../shared/icono/icono';
import { abrirPdf } from '../../../shared/utils/descarga';
import { DeclaracionEstado } from '../declaracion-estado';

/** «Ver declaración» y «Enviar declaración» al pie de la última sección, como el sistema anterior. */
@Component({
  selector: 'app-fin-declaracion',
  imports: [Icono, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="btn btn--primary fin__boton"
      [disabled]="abriendo()"
      (click)="ver()"
    >
      <app-icono nombre="ver" />
      <span>{{ abriendo() ? 'Abriendo…' : 'Ver declaración' }}</span>
    </button>
    @if (puedeEnviar()) {
      <a
        class="btn btn--primary fin__boton"
        [routerLink]="['/declaraciones', estado.declaracionId(), 'enviar']"
      >
        <app-icono nombre="enviar" />
        <span>Enviar declaración</span>
      </a>
    }
  `,
  styles: `
    :host {
      display: contents;
    }
    .fin__boton {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      border-radius: 999px;
    }
  `,
})
export class FinDeclaracion {
  protected readonly estado = inject(DeclaracionEstado);
  private readonly declaraciones = inject(DeclaracionesService);
  private readonly toast = inject(ToastService);
  protected readonly abriendo = signal(false);
  protected readonly puedeEnviar = computed(() => this.estado.resumen()?.editable === true);

  protected ver(): void {
    const id = this.estado.declaracionId();
    if (this.abriendo() || id === null) return;
    this.abriendo.set(true);
    this.declaraciones.pdf(id).subscribe({
      next: (blob) => {
        this.abriendo.set(false);
        abrirPdf(blob);
      },
      error: (err) => {
        this.abriendo.set(false);
        this.toast.errorHttp(err, 'No se pudo abrir la declaración.');
      },
    });
  }
}
