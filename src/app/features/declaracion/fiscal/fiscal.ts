import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  DeclaracionFiscal,
  FiscalService,
  MAX_BYTES_PDF,
} from '../../../core/services/fiscal.service';
import { ToastService } from '../../../core/services/toast.service';
import { AclaracionSeccion } from '../../../shared/aclaracion-seccion/aclaracion-seccion';
import { Icono } from '../../../shared/icono/icono';
import { Ayuda } from '../../../shared/ayuda/ayuda';
import { TablaSkeleton } from '../../../shared/estado/tabla-skeleton';
import { FileUpload } from '../../../shared/file-upload/file-upload';
import { abrirPdf } from '../../../shared/utils/descarga';
import { DeclaracionEstado } from '../declaracion-estado';

export const CLAVE_FISCAL = 'declaracion-fiscal';

/**
 * Sección «Declaración fiscal» (documentosat del sistema anterior): si está obligado a
 * presentarla y, si sí, el acuse del SAT en PDF. Es la única sección con archivo.
 */
@Component({
  selector: 'app-declaracion-fiscal',
  standalone: true,
  imports: [AclaracionSeccion, Ayuda, FileUpload, Icono, RouterLink, TablaSkeleton],
  templateUrl: './fiscal.html',
  styleUrls: ['../seccion/seccion.scss', './fiscal.scss'],
})
export class Fiscal {
  protected readonly estado = inject(DeclaracionEstado);
  private readonly fiscal = inject(FiscalService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly clave = CLAVE_FISCAL;
  protected readonly maxBytes = MAX_BYTES_PDF;
  protected readonly datos = signal<DeclaracionFiscal | null>(null);
  protected readonly obligado = signal<boolean | null>(null);
  protected readonly archivo = signal<File | null>(null);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal(false);
  protected readonly guardando = signal(false);
  protected readonly abriendo = signal(false);

  protected readonly soloLectura = computed(() => !this.estado.resumen()?.editable);
  protected readonly aclaracionDisponible = computed(
    () => this.estado.resumen()?.aclaracion === 'disponible',
  );
  protected readonly siguiente = computed(() => this.estado.siguiente(CLAVE_FISCAL));
  /** Obligado sin acuse guardado ni elegido: falta el PDF. */
  protected readonly faltaArchivo = computed(
    () => this.obligado() === true && !this.archivo() && !this.datos()?.tieneArchivo,
  );

  constructor() {
    effect(() => {
      const id = this.estado.declaracionId();
      if (id !== null) this.cargar(id);
    });
  }

  protected cargar(id: number): void {
    this.cargando.set(true);
    this.errorCarga.set(false);
    this.fiscal.obtener(id).subscribe({
      next: (datos) => {
        this.datos.set(datos);
        this.obligado.set(datos.requiereCargarEvidencia);
        this.cargando.set(false);
      },
      error: (err: unknown) => {
        this.cargando.set(false);
        this.errorCarga.set(true);
        this.toast.errorHttp(err, 'No se pudo cargar la declaración fiscal.');
      },
    });
  }

  protected guardar(): void {
    const id = this.estado.declaracionId();
    const obligado = this.obligado();
    if (id === null || obligado === null || this.guardando() || this.faltaArchivo()) return;
    this.guardando.set(true);
    this.fiscal.guardar(id, obligado, this.archivo()).subscribe({
      next: (datos) => {
        this.guardando.set(false);
        this.datos.set(datos);
        this.archivo.set(null);
        this.toast.success('Declaración fiscal guardada.');
        this.estado.recargarSecciones();
        const sig = this.siguiente();
        void this.router.navigate(sig ? ['/declaraciones', id, sig.clave] : ['/declaraciones', id]);
      },
      error: (err: unknown) => {
        this.guardando.set(false);
        this.toast.errorHttp(err, 'No se pudo guardar la declaración fiscal.');
      },
    });
  }

  protected verAcuse(): void {
    const id = this.estado.declaracionId();
    if (id === null || this.abriendo()) return;
    this.abriendo.set(true);
    this.fiscal.archivo(id).subscribe({
      next: (blob) => {
        this.abriendo.set(false);
        abrirPdf(blob);
      },
      error: (err: unknown) => {
        this.abriendo.set(false);
        this.toast.errorHttp(err, 'No se pudo abrir el acuse.');
      },
    });
  }
}
