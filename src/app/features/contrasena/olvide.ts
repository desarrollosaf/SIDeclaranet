import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ContrasenaService, RespuestaOlvide } from '../../core/services/contrasena.service';
import { AccesoLayout } from '../../shared/acceso-layout/acceso-layout';
import { mensajeDeError } from '../../shared/utils/descarga';
import { EMAIL } from '../../shared/utils/validadores';

/** "Olvidé mi contraseña": pide el correo de la cuenta y manda el enlace. */
@Component({
  selector: 'app-olvide',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, AccesoLayout],
  templateUrl: './olvide.html',
  styleUrl: './contrasena.scss',
})
export class Olvide {
  private readonly fb = inject(FormBuilder);
  private readonly contrasenaService = inject(ContrasenaService);

  protected readonly loading = signal(false);
  protected readonly shake = signal(false);
  protected readonly authMessage = signal('');
  /** 503: el cambio está apagado; es un aviso, el correo escrito no está mal. */
  protected readonly noDisponible = signal('');
  protected readonly respuesta = signal<RespuestaOlvide | null>(null);
  private shakeTimer?: ReturnType<typeof setTimeout>;

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.pattern(EMAIL)]],
  });

  /** Ruta interna del enlace (el backend entrega la URL completa). */
  protected rutaEnlace(enlace: string): string {
    try {
      return new URL(enlace).pathname;
    } catch {
      return '/recuperar-contrasena';
    }
  }

  protected invalid(): boolean {
    const c = this.form.controls.email;
    return (c.invalid && (c.touched || c.dirty)) || (!!this.authMessage() && !this.loading());
  }

  protected clearAuthError(): void {
    if (this.authMessage()) this.authMessage.set('');
    if (this.noDisponible()) this.noDisponible.set('');
  }

  protected submit(): void {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.noDisponible.set('');
    this.contrasenaService.olvide(this.form.getRawValue().email.trim()).subscribe({
      next: (respuesta) => {
        this.loading.set(false);
        this.respuesta.set(respuesta);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        const texto =
          mensajeDeError(err) ?? 'No se pudo procesar la solicitud. Intenta de nuevo más tarde.';
        if (err.status === 503) {
          this.authMessage.set('');
          this.noDisponible.set(texto);
          return;
        }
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
