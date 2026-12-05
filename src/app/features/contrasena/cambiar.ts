import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ContrasenaService } from '../../core/services/contrasena.service';
import { ToastService } from '../../core/services/toast.service';
import { mensajeDeError } from '../../shared/utils/descarga';
import { coincideCon } from '../../shared/utils/validadores';

type Campo = 'actual' | 'password' | 'confirmarPassword';

/** "Cambiar contraseña" con la sesión iniciada (menú del usuario). */
@Component({
  selector: 'app-cambiar-contrasena',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './cambiar.html',
  styleUrl: './cambiar.scss',
})
export class CambiarContrasena {
  private readonly fb = inject(FormBuilder);
  private readonly contrasenaService = inject(ContrasenaService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly guardando = signal(false);
  protected readonly mensajeError = signal('');
  protected readonly mostrar = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    actual: ['', [Validators.required, Validators.maxLength(128)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
    confirmarPassword: ['', [Validators.required, coincideCon('password')]],
  });

  constructor() {
    this.form.controls.password.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() =>
        this.form.controls.confirmarPassword.updateValueAndValidity({ emitEvent: false }),
      );
  }

  protected invalido(campo: Campo): boolean {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  protected error(campo: Campo): string {
    const c = this.form.controls[campo];
    if (!c.errors || !(c.touched || c.dirty)) return '';
    if (c.hasError('required')) {
      if (campo === 'actual') return 'La contraseña actual es obligatoria.';
      return campo === 'password'
        ? 'La contraseña nueva es obligatoria.'
        : 'Confirma la contraseña.';
    }
    if (c.hasError('minlength')) return 'La contraseña debe tener al menos 8 caracteres.';
    if (c.hasError('maxlength')) return 'La contraseña es demasiado larga.';
    return 'Las contraseñas no coinciden.';
  }

  protected guardar(): void {
    if (this.guardando()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.guardando.set(true);
    this.mensajeError.set('');
    const { actual, password, confirmarPassword } = this.form.getRawValue();
    this.contrasenaService.cambiar(actual, password, confirmarPassword).subscribe({
      next: ({ mensaje }) => {
        this.guardando.set(false);
        this.toast.success(mensaje);
        void this.router.navigateByUrl('/home');
      },
      error: (err: HttpErrorResponse) => {
        this.guardando.set(false);
        this.mensajeError.set(
          mensajeDeError(err) ?? 'No se pudo cambiar la contraseña. Intenta de nuevo más tarde.',
        );
      },
    });
  }

  protected cancelar(): void {
    void this.router.navigateByUrl('/home');
  }
}
