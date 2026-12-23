import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  DeclaracionFiscal,
  FiscalService,
  MAX_BYTES_PDF,
} from '../../../core/services/fiscal.service';
import { ToastService } from '../../../core/services/toast.service';
import { AclaracionSeccion } from '../../../shared/aclaracion-seccion/aclaracion-seccion';
import { ConfirmacionService } from '../../../shared/confirmacion/confirmacion.service';
import { Icono } from '../../../shared/icono/icono';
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
  imports: [AclaracionSeccion, FileUpload, Icono, RouterLink, TablaSkeleton],
  templateUrl: './fiscal.html',
  styleUrls: ['../seccion/seccion.scss', './fiscal.scss'],
})
export class Fiscal {
  protected readonly estado = inject(DeclaracionEstado);
  private readonly fiscal = inject(FiscalService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly destroyRef = inject(DestroyRef);
  private destruido = false;
  private preguntando = false;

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
  protected readonly anterior = computed(() => this.estado.anterior(CLAVE_FISCAL));
  /** Obligado sin acuse guardado ni elegido: falta el PDF. */
  protected readonly faltaArchivo = computed(
    () => this.obligado() === true && !this.archivo() && !this.datos()?.tieneArchivo,
  );

  constructor() {
    this.destroyRef.onDestroy(() => (this.destruido = true));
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
        // Sin respuesta guardada arranca en «No», como en el sistema anterior.
        this.obligado.set(datos.requiereCargarEvidencia ?? false);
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
    if (id === null || obligado === null || this.guardando() || this.preguntando) return;
    if (this.faltaArchivo()) return;
    // «No» con acuse guardado o archivo elegido: el servidor lo borraría, así que se pregunta antes.
    if (obligado === false && (this.datos()?.tieneArchivo || this.archivo())) {
      void this.confirmarYGuardarNo(id);
      return;
    }
    this.enviar(id, obligado);
  }

  private async confirmarYGuardarNo(id: number): Promise<void> {
    this.preguntando = true;
    const soloElegido = !this.datos()?.tieneArchivo;
    let aceptado: boolean;
    try {
      aceptado = await this.confirmacion.confirmar({
        titulo: 'Cambiar a «No»',
        mensaje: soloElegido
          ? 'Se descartará el archivo que elegiste.'
          : 'Se borrará el acuse que ya subiste.',
        textoConfirmar: 'Cambiar a No',
        textoCancelar: 'Conservar',
        tipo: 'advertencia',
      });
    } finally {
      this.preguntando = false;
    }
    if (this.destruido || this.estado.declaracionId() !== id) return;
    if (!aceptado) {
      this.obligado.set(true);
      return;
    }
    this.enviar(id, false);
  }

  private enviar(id: number, obligado: boolean): void {
    this.guardando.set(true);
    // Con «No» no se manda archivo.
    this.fiscal.guardar(id, obligado, obligado ? this.archivo() : null).subscribe({
      next: (datos) => {
        this.toast.success('Declaración fiscal guardada.');
        this.estado.recargarSecciones();
        // Si el usuario ya se fue (otra declaración o pantalla), no se toca ni se navega.
        if (this.destruido || this.estado.declaracionId() !== id) return;
        this.guardando.set(false);
        this.datos.set(datos);
        this.archivo.set(null);
        const sig = this.siguiente();
        void this.router.navigate(sig ? ['/declaraciones', id, sig.clave] : ['/declaraciones', id]);
      },
      error: (err: unknown) => {
        if (!this.destruido) this.guardando.set(false);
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
