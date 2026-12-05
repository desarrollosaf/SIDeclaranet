import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { EnvioService, EstadoEnvio, FaltanteEnvio } from '../../../core/services/envio.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmacionService } from '../../../shared/confirmacion/confirmacion.service';

/** Último paso de la declaración: muestra lo que falta y, si está completa, la envía. */
@Component({
  selector: 'app-enviar-declaracion',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './enviar.html',
  styleUrl: './enviar.scss',
})
export class EnviarDeclaracion {
  private readonly envio = inject(EnvioService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly id = signal<number | null>(null);
  protected readonly cargando = signal(true);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  protected readonly estado = signal<EstadoEnvio | null>(null);

  constructor() {
    // El id es el parámetro de /declaraciones/:id (ruta padre).
    (this.route.parent ?? this.route).paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const id = Number(params.get('id'));
        this.id.set(Number.isInteger(id) && id > 0 ? id : null);
        this.cargar();
      });
  }

  protected cargar(): void {
    const id = this.id();
    if (id === null) {
      this.error.set('No se encontró la declaración.');
      this.cargando.set(false);
      return;
    }
    this.cargando.set(true);
    this.error.set('');
    this.envio.estado(id).subscribe({
      next: (estado) => {
        this.estado.set(estado);
        this.cargando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        const mensaje = err.error?.message;
        this.error.set(
          typeof mensaje === 'string'
            ? mensaje
            : 'No se pudo consultar el estado de la declaración.',
        );
        this.cargando.set(false);
      },
    });
  }

  protected async enviar(): Promise<void> {
    const id = this.id();
    const estado = this.estado();
    if (
      id === null ||
      !estado ||
      estado.enviada ||
      estado.faltantes.length > 0 ||
      estado.disponibleDesde !== null ||
      this.enviando()
    ) {
      return;
    }
    this.enviando.set(true);
    try {
      let mensaje = '';
      const confirmado = await this.confirmacion.confirmar({
        titulo: '¿ESTÁ SEGURO?',
        mensaje: 'AL OPRIMIR ACEPTAR SE ENVIARÁ LA DECLARACIÓN Y NO PODRÁ REALIZAR CAMBIOS.',
        tipo: 'advertencia',
        textoConfirmar: 'Aceptar',
        alConfirmar: async () => {
          mensaje = (await firstValueFrom(this.envio.enviar(id))).mensaje;
        },
      });
      if (confirmado) {
        this.toast.success(mensaje);
        await this.router.navigateByUrl('/home');
      }
    } catch (err) {
      this.alFallar(err);
    } finally {
      this.enviando.set(false);
    }
  }

  private alFallar(err: unknown): void {
    const estatus = (err as HttpErrorResponse)?.status;
    if (estatus === 422) {
      const disponibleDesde = (err as HttpErrorResponse).error?.disponibleDesde as
        string | undefined;
      if (disponibleDesde) {
        const actual = this.estado();
        if (actual) this.estado.set({ ...actual, disponibleDesde });
        this.toast.errorHttp(err, 'Todavía no se puede enviar la declaración.');
        return;
      }
      const faltantes = (err as HttpErrorResponse).error?.faltantes as FaltanteEnvio[] | undefined;
      const actual = this.estado();
      if (actual && Array.isArray(faltantes)) {
        this.estado.set({ ...actual, faltantes });
      }
      this.toast.errorHttp(err, 'Faltan secciones por registrar.');
    } else if (estatus === 409) {
      this.toast.errorHttp(err, 'La declaración ya fue enviada.');
      this.cargar();
    } else {
      this.toast.errorHttp(err, '¡Ocurrió un error al enviar la declaración!');
    }
  }
}
