import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { DetalleSolicitud, SolicitudService } from '../../core/services/solicitud.service';
import { AccesoLayout } from '../../shared/acceso-layout/acceso-layout';

/** Pantalla a la que lleva el enlace del correo: muestra los datos de la declaración. */
@Component({
  selector: 'app-solicitud-detalle',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, AccesoLayout],
  templateUrl: './solicitud-detalle.html',
  styleUrl: './solicitud.scss',
})
export class SolicitudDetalle {
  private readonly solicitudService = inject(SolicitudService);

  /** Token de la ruta (withComponentInputBinding). */
  readonly token = input.required<string>();

  protected readonly cargando = signal(true);
  protected readonly error = signal('');
  protected readonly detalle = signal<DetalleSolicitud | null>(null);

  constructor() {
    toObservable(this.token)
      .pipe(
        tap(() => {
          this.cargando.set(true);
          this.error.set('');
        }),
        switchMap((token) =>
          this.solicitudService.detalle(token).pipe(
            catchError((err: HttpErrorResponse) => {
              const mensaje = err.error?.message;
              this.error.set(
                typeof mensaje === 'string'
                  ? mensaje
                  : 'No se pudo consultar la declaración. Intenta de nuevo más tarde.',
              );
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((detalle) => {
        this.detalle.set(detalle);
        this.cargando.set(false);
      });
  }
}
