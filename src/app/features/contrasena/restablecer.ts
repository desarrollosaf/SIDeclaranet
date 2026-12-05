import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { ContrasenaService } from '../../core/services/contrasena.service';
import { AccesoLayout } from '../../shared/acceso-layout/acceso-layout';
import { mensajeDeError } from '../../shared/utils/descarga';
import { coincideCon } from '../../shared/utils/validadores';

/** Pantalla del enlace del correo: captura la contraseña nueva. */
@Component({
  selector: 'app-restablecer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, AccesoLayout],
  templateUrl: './restablecer.html',
  styleUrl: './contrasena.scss',
})
export class Restablecer {
  private readonly fb = inject(FormBuilder);
  private readonly contrasenaService = inject(ContrasenaService);
  private readonly router = inject(Router);

  /** Token de la ruta (withComponentInputBinding). */
  readonly token = input.required<string>();

  protected readonly cargando = signal(true);
  protected readonly errorEnlace = signal('');
  protected readonly email = signal('');
  protected readonly loading = signal(false);
  protected readonly authMessage = signal('');
  protected readonly showPassword = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
    confirmarPassword: ['', [Validators.required, coincideCon('password')]],
  });

  constructor() {
    this.form.controls.password.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() =>
        this.form.controls.confirmarPassword.updateValueAndValidity({ emitEvent: false }),
      );

    toObservable(this.token)
      .pipe(
        tap(() => {
          this.cargando.set(true);
          this.errorEnlace.set('');
        }),
        switchMap((token) =>
          this.contrasenaService.verificar(token).pipe(
            catchError((err: HttpErrorResponse) => {
              this.errorEnlace.set(
                mensajeDeError(err) ??
                  'No se pudo validar el enlace. Intenta de nuevo más tarde.',
              );
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((datos) => {
        this.email.set(datos?.email ?? '');
        this.cargando.set(false);
      });
  }

  protected invalido(campo: 'password' | 'confirmarPassword'): boolean {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  protected error(campo: 'password' | 'confirmarPassword'): string {
    const c = this.form.controls[campo];
    if (!c.errors || !(c.touched || c.dirty)) return '';
    if (c.hasError('required'))
      return campo === 'password'
        ? 'La contraseña es obligatoria.'
        : 'Confirma la contraseña.';
    if (c.hasError('minlength')) return 'La contraseña debe tener al menos 8 caracteres.';
    if (c.hasError('maxlength')) return 'La contraseña es demasiado larga.';
    return 'Las contraseñas no coinciden.';
  }

  protected togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  protected submit(): void {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.authMessage.set('');
    const { password, confirmarPassword } = this.form.getRawValue();
    this.contrasenaService.restablecer(this.token(), password, confirmarPassword).subscribe({
      next: ({ mensaje }) => {
        this.loading.set(false);
        // El login muestra el aviso verde que trae el estado de la navegación.
        void this.router.navigateByUrl('/login', { state: { registro: { mensaje } } });
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        const texto =
          mensajeDeError(err) ?? 'No se pudo cambiar la contraseña. Intenta de nuevo más tarde.';
        // Enlace caducado o ya usado: se muestra como error del enlace.
        if (err.status === 410) this.errorEnlace.set(texto);
        else this.authMessage.set(texto);
      },
    });
  }
}
