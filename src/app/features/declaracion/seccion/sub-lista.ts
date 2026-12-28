import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import {
  DatosSubLista,
  MotivoBajaPeticion,
  RegistroSeccion,
  SeccionesService,
} from '../../../core/services/secciones.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmacionService } from '../../../shared/confirmacion/confirmacion.service';
import { Icono } from '../../../shared/icono/icono';
import { Modal } from '../../../shared/modal/modal';
import { mensajeDeError } from '../../../shared/utils/descarga';
import { SubListaSeccion, todosLosCampos } from '../secciones';
import { CamposFormulario } from './campos-formulario';
import { FichasRegistros, subtituloFicha, tituloFicha } from './fichas-registros';
import { FormularioDinamico } from './formulario-dinamico';
import { textoCelda } from './formulario-seccion';
import { ModalBaja } from './modal-baja';

/**
 * Lista anidada dentro de un registro (p. ej. empleos de la pareja) con su propio alta,
 * edición y baja. Habla con .../secciones/:clave/:registroId/:sub.
 */
@Component({
  selector: 'app-sub-lista',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CamposFormulario, FichasRegistros, Icono, Modal, ModalBaja],
  templateUrl: './sub-lista.html',
  styleUrl: './sub-lista.scss',
})
export class SubLista {
  private readonly api = inject(SeccionesService);
  private readonly toast = inject(ToastService);
  private readonly confirmacion = inject(ConfirmacionService);

  readonly declaracionId = input.required<number>();
  /** Clave de la sección padre. */
  readonly clave = input.required<string>();
  readonly registroId = input.required<number>();
  readonly definicion = input.required<SubListaSeccion>();
  readonly soloLectura = input(false);
  readonly tipoMovimientoId = input<number | null>(null);

  protected readonly datos = signal<DatosSubLista | null>(null);
  protected readonly cargando = signal(false);
  protected readonly errorCarga = signal(false);
  protected readonly guardando = signal(false);
  protected readonly errores = signal<string[]>([]);
  protected readonly modalAbierto = signal(false);
  protected readonly enEdicion = signal<RegistroSeccion | null>(null);
  protected readonly bajaPendiente = signal<RegistroSeccion | null>(null);

  protected readonly formulario = new FormularioDinamico(
    {
      config: () => this.definicion().config,
      tipoMovimientoId: () => this.tipoMovimientoId(),
      soloLectura: () => this.soloLectura(),
      opcionesDe: (catalogo, padreId) => this.api.catalogoDependiente(catalogo, padreId),
      alFallarOpciones: () => this.toast.errorHttp(null, 'No se pudieron cargar las opciones.'),
    },
    inject(DestroyRef),
  );

  protected readonly registros = computed(() => this.datos()?.registros ?? []);
  protected readonly motivos = computed(() => this.datos()?.catalogos['motivosBaja'] ?? []);

  constructor() {
    effect(() => {
      this.registroId();
      this.definicion();
      untracked(() => this.cargar());
    });
  }

  private cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(false);
    this.api
      .obtenerSub(this.declaracionId(), this.clave(), this.registroId(), this.definicion().clave)
      .subscribe({
        next: (datos) => {
          this.datos.set(datos);
          this.cargando.set(false);
          this.formulario.preparar();
        },
        error: () => {
          this.cargando.set(false);
          this.errorCarga.set(true);
        },
      });
  }

  protected celda(registro: RegistroSeccion, nombre: string): string {
    const campo = todosLosCampos(this.definicion().config).find((c) => c.nombre === nombre);
    return textoCelda(
      registro,
      campo,
      nombre,
      this.datos()?.catalogos,
      this.formulario.dependientes(),
    );
  }

  protected readonly titulo = (r: RegistroSeccion) =>
    tituloFicha(this.definicion().config.columnas, (c) => this.celda(r, c));
  protected readonly subtitulo = (r: RegistroSeccion) =>
    subtituloFicha(this.definicion().config.columnas, (c) => this.celda(r, c));

  protected agregar(): void {
    this.enEdicion.set(null);
    this.errores.set([]);
    this.formulario.vaciar(true);
    this.modalAbierto.set(true);
  }

  protected editar(registro: RegistroSeccion): void {
    this.enEdicion.set(registro);
    this.errores.set([]);
    this.formulario.vaciar();
    this.formulario.rellenar(registro);
    this.formulario.sincronizar();
    this.formulario.marcarPendientes();
    this.modalAbierto.set(true);
  }

  protected cerrarModal(): void {
    if (!this.guardando()) this.modalAbierto.set(false);
  }

  protected guardar(evento: Event): void {
    evento.preventDefault();
    if (this.guardando() || this.soloLectura()) return;
    const form = this.formulario.form();
    if (form.invalid) {
      form.markAllAsTouched();
      return;
    }
    this.guardando.set(true);
    this.errores.set([]);
    const valores = this.formulario.valores();
    const editando = this.enEdicion();
    const sub = this.definicion().clave;
    const peticion = editando?.id
      ? this.api.actualizarSub(
          this.declaracionId(),
          this.clave(),
          this.registroId(),
          sub,
          editando.id,
          valores,
        )
      : this.api.agregarSub(this.declaracionId(), this.clave(), this.registroId(), sub, valores);
    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.modalAbierto.set(false);
        this.toast.success('Registro guardado.');
        this.cargar();
      },
      error: (err: HttpErrorResponse) => this.alFallar(err, 'No se pudo guardar el registro.'),
    });
  }

  private alFallar(err: HttpErrorResponse, respaldo: string): void {
    this.guardando.set(false);
    const mensajes = err.error?.message;
    if (err.status === 400 && Array.isArray(mensajes)) this.errores.set(mensajes);
    else if (err.status === 400 && typeof mensajes === 'string') this.errores.set([mensajes]);
    this.toast.errorHttp(err, mensajeDeError(err) ?? respaldo);
  }

  // ----- Baja ------------------------------------------------------------------

  protected async darDeBaja(registro: RegistroSeccion): Promise<void> {
    if (!registro.id) return;
    // Enviado y con catálogo de motivos: modal con motivo; si no, solo confirmación.
    if (registro.enviado && this.motivos().length > 0) {
      this.errores.set([]);
      this.bajaPendiente.set(registro);
      return;
    }
    const registroId = registro.id;
    try {
      const confirmado = await this.confirmacion.confirmar({
        titulo: 'Dar de baja',
        mensaje: '¿Deseas dar de baja este registro?',
        textoConfirmar: 'Dar de baja',
        peligro: true,
        alConfirmar: () =>
          new Promise<void>((resolver, rechazar) =>
            this.bajar(registroId).subscribe({ next: () => resolver(), error: rechazar }),
          ),
      });
      if (!confirmado) return;
      this.toast.success('Registro dado de baja.');
      this.cargar();
    } catch (error) {
      this.toast.errorHttp(error, 'No se pudo dar de baja el registro.');
    }
  }

  private bajar(subId: number, motivo?: MotivoBajaPeticion) {
    return this.api.bajaSub(
      this.declaracionId(),
      this.clave(),
      this.registroId(),
      this.definicion().clave,
      subId,
      motivo,
    );
  }

  protected confirmarBaja(motivo: MotivoBajaPeticion): void {
    const registro = this.bajaPendiente();
    if (!registro?.id || this.guardando()) return;
    this.guardando.set(true);
    this.errores.set([]);
    this.bajar(registro.id, motivo).subscribe({
      next: () => {
        this.guardando.set(false);
        this.bajaPendiente.set(null);
        this.toast.success('Registro dado de baja.');
        this.cargar();
      },
      error: (err: HttpErrorResponse) => this.alFallar(err, 'No se pudo dar de baja el registro.'),
    });
  }

  protected cerrarBaja(): void {
    this.bajaPendiente.set(null);
  }
}
