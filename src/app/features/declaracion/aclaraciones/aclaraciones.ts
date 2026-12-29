import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  AclaracionesDeclaracion,
  AclaracionesService,
  SeccionAclaracion,
} from '../../../core/services/aclaraciones.service';
import { ToastService } from '../../../core/services/toast.service';
import { AclaracionSeccion } from '../../../shared/aclaracion-seccion/aclaracion-seccion';
import { ConfirmacionService } from '../../../shared/confirmacion/confirmacion.service';
import { TablaSkeleton } from '../../../shared/estado/tabla-skeleton';
import { DeclaracionEstado } from '../declaracion-estado';

/**
 * Aclaraciones de una declaración enviada: un cuadro por sección y el envío final,
 * después del cual ya no se pueden cambiar (como «Enviar aclaración» del sistema anterior).
 */
@Component({
  selector: 'app-aclaraciones',
  standalone: true,
  imports: [AclaracionSeccion, TablaSkeleton],
  templateUrl: './aclaraciones.html',
  styleUrls: ['../seccion/seccion.scss', './aclaraciones.scss'],
})
export class Aclaraciones {
  protected readonly estado = inject(DeclaracionEstado);
  private readonly aclaraciones = inject(AclaracionesService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly datos = signal<AclaracionesDeclaracion | null>(null);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal(false);
  protected readonly disponible = computed(() => this.datos()?.estado === 'disponible');
  // Las de intereses (tipo 5) no llevan el texto del artículo 41.
  protected readonly conArticulo41 = computed(() => {
    const tipo = this.estado.resumen()?.tipoMovimientoId;
    return tipo !== undefined && tipo !== 5;
  });
  protected readonly capturadas = computed(
    () =>
      this.datos()?.secciones.filter((s) => (s.observaciones ?? '').trim() || s.tieneArchivo)
        .length ?? 0,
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
    this.aclaraciones.listar(id).subscribe({
      next: (datos) => {
        this.datos.set(datos);
        this.cargando.set(false);
      },
      error: (err: unknown) => {
        this.cargando.set(false);
        this.errorCarga.set(true);
        this.toast.errorHttp(err, 'No se pudieron consultar las aclaraciones.');
      },
    });
  }

  /** Mantiene la lista al día cuando un cuadro guarda su aclaración. */
  protected alGuardar(seccion: SeccionAclaracion): void {
    this.datos.update((d) =>
      d
        ? { ...d, secciones: d.secciones.map((s) => (s.clave === seccion.clave ? seccion : s)) }
        : d,
    );
  }

  protected async enviar(): Promise<void> {
    const id = this.estado.declaracionId();
    if (id === null || !this.disponible()) return;
    try {
      const confirmado = await this.confirmacion.confirmar({
        titulo: '¿Está seguro?',
        mensaje:
          'Al oprimir el botón Aceptar se enviará la aclaración y no podrá realizar cambios.',
        textoConfirmar: 'Aceptar',
        textoProcesando: 'Enviando…',
        tipo: 'advertencia',
        alConfirmar: () =>
          new Promise((resolver, rechazar) =>
            this.aclaraciones.enviar(id).subscribe({ next: resolver, error: rechazar }),
          ),
      });
      if (!confirmado) return;
      this.toast.success('Aclaración enviada.');
      void this.router.navigate(['/home']);
    } catch (err) {
      this.toast.errorHttp(err, 'No se pudo enviar la aclaración.');
    }
  }
}
