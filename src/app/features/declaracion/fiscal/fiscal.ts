import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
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
import { abrirPdf, descargarBlob } from '../../../shared/utils/descarga';
import { DeclaracionEstado } from '../declaracion-estado';

export const CLAVE_FISCAL = 'declaracion-fiscal';

/** Acuse guardado listo para mostrarse, según el tipo que manda el servidor. */
type VistaAcuse =
  | { tipo: 'pdf'; blob: Blob; url: SafeResourceUrl }
  | { tipo: 'imagen'; blob: Blob; url: string }
  | { tipo: 'otro'; blob: Blob; nombre: string };

const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const NOMBRES_DESCARGA: Record<string, string> = {
  'application/msword': 'acuse.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'acuse.docx',
};

/**
 * Sección «Declaración fiscal» (documentosat del sistema anterior): si está obligado a
 * presentarla y, si sí, el acuse del SAT (nuevo: PDF). Es la única sección con archivo.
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
  private readonly sanitizer = inject(DomSanitizer);
  private urlAcuse: string | null = null;
  /** Cambia cada vez que se suelta la vista, para ignorar respuestas tardías. */
  private peticionAcuse = 0;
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
  protected readonly vista = signal<VistaAcuse | null>(null);
  protected readonly cargandoVista = signal(false);
  protected readonly errorVista = signal(false);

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
    this.destroyRef.onDestroy(() => {
      this.destruido = true;
      this.liberarVista();
    });
    effect(() => {
      const id = this.estado.declaracionId();
      if (id !== null) untracked(() => this.cargar(id));
    });
    // Con acuse guardado y «Sí», se muestra dentro de la página.
    effect(() => {
      const id = this.estado.declaracionId();
      if (id === null || !this.datos()?.tieneArchivo || !this.obligado()) return;
      untracked(() => {
        if (!this.vista() && !this.cargandoVista() && !this.errorVista()) this.cargarVista(id);
      });
    });
  }

  protected cargar(id: number): void {
    this.cargando.set(true);
    this.errorCarga.set(false);
    // Nada de la declaración anterior se queda a la vista.
    this.liberarVista();
    this.datos.set(null);
    this.fiscal.obtener(id).subscribe({
      next: (datos) => {
        if (this.estado.declaracionId() !== id) return;
        this.datos.set(datos);
        // Sin respuesta guardada arranca en «No», como en el sistema anterior.
        this.obligado.set(datos.requiereCargarEvidencia ?? false);
        this.cargando.set(false);
      },
      error: (err: unknown) => {
        if (this.estado.declaracionId() !== id) return;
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
    const nuevo = obligado ? this.archivo() : null;
    this.fiscal.guardar(id, obligado, nuevo).subscribe({
      next: (datos) => {
        this.toast.success('Declaración fiscal guardada.');
        this.estado.recargarSecciones();
        // Si el usuario ya se fue (otra declaración o pantalla), no se toca ni se navega.
        if (this.destruido || this.estado.declaracionId() !== id) return;
        this.guardando.set(false);
        // Archivo nuevo o «No»: la vista anterior ya no sirve.
        if (nuevo || !obligado) this.liberarVista();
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

  protected reintentarVista(): void {
    const id = this.estado.declaracionId();
    if (id === null) return;
    this.liberarVista();
    this.cargarVista(id);
  }

  protected verAcuse(): void {
    const vista = this.vista();
    if (vista && vista.tipo !== 'otro') abrirPdf(vista.blob);
  }

  protected descargarAcuse(): void {
    const vista = this.vista();
    if (vista?.tipo === 'otro') descargarBlob(vista.blob, vista.nombre);
  }

  private cargarVista(id: number): void {
    const peticion = ++this.peticionAcuse;
    const vigente = () => peticion === this.peticionAcuse && this.estado.declaracionId() === id;
    this.cargandoVista.set(true);
    this.fiscal.archivo(id).subscribe({
      next: (blob) => {
        if (!vigente()) return;
        this.cargandoVista.set(false);
        this.vista.set(this.crearVista(blob));
      },
      error: () => {
        if (!vigente()) return;
        this.cargandoVista.set(false);
        this.errorVista.set(true);
      },
    });
  }

  /** Solo los tipos de la lista se muestran; cualquier otro se ofrece para descargar. */
  private crearVista(blob: Blob): VistaAcuse {
    if (blob.type === 'application/pdf') {
      this.urlAcuse = URL.createObjectURL(blob);
      // Solo se confía en la URL blob: creada aquí y para un PDF.
      const url = this.sanitizer.bypassSecurityTrustResourceUrl(this.urlAcuse);
      return { tipo: 'pdf', blob, url };
    }
    if (TIPOS_IMAGEN.includes(blob.type)) {
      this.urlAcuse = URL.createObjectURL(blob);
      return { tipo: 'imagen', blob, url: this.urlAcuse };
    }
    return { tipo: 'otro', blob, nombre: NOMBRES_DESCARGA[blob.type] ?? 'acuse' };
  }

  private liberarVista(): void {
    this.peticionAcuse++;
    if (this.urlAcuse) URL.revokeObjectURL(this.urlAcuse);
    this.urlAcuse = null;
    this.vista.set(null);
    this.cargandoVista.set(false);
    this.errorVista.set(false);
  }
}
