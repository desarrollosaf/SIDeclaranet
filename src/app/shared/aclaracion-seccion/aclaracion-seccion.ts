import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AclaracionesService,
  CLAVE_FISCAL,
  SeccionAclaracion,
} from '../../core/services/aclaraciones.service';
import { MAX_BYTES_PDF } from '../../core/services/fiscal.service';
import { ToastService } from '../../core/services/toast.service';
import { FileUpload } from '../file-upload/file-upload';
import { abrirPdf } from '../utils/descarga';

/** Largo máximo de una aclaración (el servidor también lo valida). */
export const MAX_ACLARACION = 10000;

/**
 * Aclaración de una sección, como el cuadro «Aclaraciones / observaciones» del sistema
 * anterior. La usa la página de aclaraciones (con `seccion` ya cargada) y cada sección
 * de la declaración (solo con `declaracionId` y `clave`: la consulta por su cuenta).
 */
@Component({
  selector: 'app-aclaracion-seccion',
  standalone: true,
  imports: [FormsModule, FileUpload],
  templateUrl: './aclaracion-seccion.html',
  styleUrl: './aclaracion-seccion.scss',
})
export class AclaracionSeccion {
  private readonly aclaraciones = inject(AclaracionesService);
  private readonly toast = inject(ToastService);

  readonly declaracionId = input.required<number>();
  readonly clave = input.required<string>();
  /** Si viene, no se consulta al servidor. */
  readonly seccion = input<SeccionAclaracion | null>(null);
  /** Muestra el nombre de la sección como título (en la lista de aclaraciones). */
  readonly conTitulo = input(false);
  readonly soloLectura = input(false);
  readonly guardada = output<SeccionAclaracion>();

  protected readonly actual = signal<SeccionAclaracion | null>(null);
  protected readonly texto = signal('');
  protected readonly archivo = signal<File | null>(null);
  protected readonly guardando = signal(false);
  protected readonly abriendo = signal(false);
  protected readonly esFiscal = computed(() => this.clave() === CLAVE_FISCAL);
  protected readonly maxBytes = MAX_BYTES_PDF;
  protected readonly maxLargo = MAX_ACLARACION;
  protected readonly idTexto = computed(() => `aclaracion-${this.clave()}`);
  protected readonly sinCambios = computed(
    () => this.texto().trim() === (this.actual()?.observaciones ?? '').trim() && !this.archivo(),
  );

  constructor() {
    effect(() => {
      const dada = this.seccion();
      if (dada) {
        this.aplicar(dada);
        return;
      }
      const id = this.declaracionId();
      const clave = this.clave();
      this.aclaraciones.listar(id).subscribe({
        next: (r) => {
          const s = r.secciones.find((x) => x.clave === clave);
          if (s) this.aplicar(s);
        },
        error: (err: unknown) =>
          this.toast.errorHttp(err, 'No se pudo consultar la aclaración de la sección.'),
      });
    });
  }

  protected guardar(): void {
    if (this.guardando() || this.sinCambios()) return;
    this.guardando.set(true);
    this.aclaraciones
      .guardar(this.declaracionId(), this.clave(), this.texto().trim(), this.archivo())
      .subscribe({
        next: (s) => {
          this.guardando.set(false);
          this.aplicar(s);
          this.toast.success('Aclaración guardada.');
          this.guardada.emit(s);
        },
        error: (err: unknown) => {
          this.guardando.set(false);
          this.toast.errorHttp(err, 'No se pudo guardar la aclaración.');
        },
      });
  }

  protected verArchivo(): void {
    if (this.abriendo()) return;
    this.abriendo.set(true);
    this.aclaraciones.archivoFiscal(this.declaracionId()).subscribe({
      next: (blob) => {
        this.abriendo.set(false);
        abrirPdf(blob);
      },
      error: (err: unknown) => {
        this.abriendo.set(false);
        this.toast.errorHttp(err, 'No se pudo abrir el archivo de la aclaración.');
      },
    });
  }

  private aplicar(s: SeccionAclaracion): void {
    this.actual.set(s);
    this.texto.set(s.observaciones ?? '');
    this.archivo.set(null);
  }
}
