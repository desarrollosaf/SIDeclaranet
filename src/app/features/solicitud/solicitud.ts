import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RespuestaSolicitud, SolicitudService } from '../../core/services/solicitud.service';
import { AccesoLayout } from '../../shared/acceso-layout/acceso-layout';
import { EMAIL } from '../../shared/utils/validadores';

@Component({
  selector: 'app-solicitud',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, AccesoLayout],
  templateUrl: './solicitud.html',
  styleUrl: './solicitud.scss',
})
export class Solicitud {
  private readonly fb = inject(FormBuilder);
  private readonly solicitudService = inject(SolicitudService);

  protected readonly loading = signal(false);
  protected readonly shake = signal(false);
  protected readonly authMessage = signal('');
  protected readonly respuesta = signal<RespuestaSolicitud | null>(null);
  private shakeTimer?: ReturnType<typeof setTimeout>;

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.pattern(EMAIL)]],
  });

  /** Ruta interna del enlace (el backend entrega la URL completa) para usar con routerLink. */
  protected rutaEnlace(enlace: string): string {
    try {
      return new URL(enlace).pathname;
    } catch {
      return '/solicitud';
    }
  }

  protected invalid(): boolean {
    const c = this.form.controls.email;
    return (c.invalid && (c.touched || c.dirty)) || (!!this.authMessage() && !this.loading());
  }

  protected clearAuthError(): void {
    if (this.authMessage()) this.authMessage.set('');
  }

  protected submit(): void {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.respuesta.set(null);
    this.solicitudService.solicitar(this.form.getRawValue().email.trim()).subscribe({
      next: (respuesta) => {
        this.loading.set(false);
        this.respuesta.set(respuesta);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        const mensaje = err.error?.message;
        const texto =
          typeof mensaje === 'string'
            ? mensaje
            : Array.isArray(mensaje)
              ? mensaje.join(' ')
              : 'No se pudo procesar la solicitud. Intenta de nuevo más tarde.';
        // Reinicia la animación en cada intento fallido.
        clearTimeout(this.shakeTimer);
        this.shake.set(false);
        this.authMessage.set('');
        setTimeout(() => {
          this.shake.set(true);
          this.authMessage.set(texto);
          this.shakeTimer = setTimeout(() => this.shake.set(false), 450);
        }, 30);
      },
    });
  }
}
