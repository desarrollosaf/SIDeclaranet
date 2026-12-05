import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { DetalleSolicitud, SolicitudService } from '../../core/services/solicitud.service';
import { AccesoLayout } from '../../shared/acceso-layout/acceso-layout';
import { descargarBlob } from '../../shared/utils/descarga';

export const NOMBRE_PDF_SOLICITUD = 'declaracion.pdf';

/** Pantalla a la que lleva el enlace del correo: datos y PDF de la declaración. */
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
  private readonly sanitizer = inject(DomSanitizer);

  /** Token de la ruta (withComponentInputBinding). */
  readonly token = input.required<string>();

  protected readonly cargando = signal(true);
  protected readonly error = signal('');
  protected readonly detalle = signal<DetalleSolicitud | null>(null);
  protected readonly cargandoPdf = signal(false);
  protected readonly errorPdf = signal('');
  /** URL temporal (blob:) del PDF para el visor; se revoca al salir o al cambiar. */
  protected readonly pdfUrl = signal<SafeResourceUrl | null>(null);
  private pdfBlob: Blob | null = null;
  private urlCruda: string | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.liberarPdf());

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
        if (detalle) this.cargarPdf();
      });
  }

  protected cargarPdf(): void {
    this.liberarPdf();
    this.cargandoPdf.set(true);
    this.errorPdf.set('');
    this.solicitudService.pdf(this.token()).subscribe({
      next: (blob) => {
        this.pdfBlob = blob;
        this.urlCruda = URL.createObjectURL(blob);
        this.pdfUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.urlCruda));
        this.cargandoPdf.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.cargandoPdf.set(false);
        this.errorPdf.set(
          err.status === 410
            ? 'El enlace ha caducado, solicita uno nuevo.'
            : 'No se pudo generar el PDF de tu declaración. Intenta de nuevo más tarde.',
        );
      },
    });
  }

  protected descargar(): void {
    if (this.pdfBlob) descargarBlob(this.pdfBlob, NOMBRE_PDF_SOLICITUD);
  }

  private liberarPdf(): void {
    if (this.urlCruda) URL.revokeObjectURL(this.urlCruda);
    this.urlCruda = null;
    this.pdfBlob = null;
    this.pdfUrl.set(null);
  }
}
