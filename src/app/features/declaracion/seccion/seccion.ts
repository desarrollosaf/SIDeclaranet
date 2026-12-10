import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import {
  DatosSeccion,
  MotivoBajaPeticion,
  RegistroSeccion,
  SeccionesService,
} from '../../../core/services/secciones.service';
import { ToastService } from '../../../core/services/toast.service';
import { ChipEstatus } from '../../../shared/ag-grid/chip-estatus';
import { Ayuda } from '../../../shared/ayuda/ayuda';
import { ConfirmacionService } from '../../../shared/confirmacion/confirmacion.service';
import { Icono } from '../../../shared/icono/icono';
import { TablaSkeleton } from '../../../shared/estado/tabla-skeleton';
import { mensajeDeError } from '../../../shared/utils/descarga';
import { DeclaracionEstado } from '../declaracion-estado';
import { CONFIG_SECCIONES, ConfigSeccion, textoPorTipo, todosLosCampos } from '../secciones';
import { CamposFormulario } from './campos-formulario';
import { FormularioDinamico } from './formulario-dinamico';
import { textoCelda } from './formulario-seccion';
import { ModalBaja } from './modal-baja';
import { SubLista } from './sub-lista';
import { TIPO_BAJA, estadoOperacion } from './tipos-operacion';

/** Sección genérica de la declaración: formulario único o lista de registros según la config. */
@Component({
  selector: 'app-seccion',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    Ayuda,
    CamposFormulario,
    ChipEstatus,
    Icono,
    ModalBaja,
    SubLista,
    TablaSkeleton,
  ],
  templateUrl: './seccion.html',
  styleUrls: ['./seccion.scss'],
})
export class Seccion {
  protected readonly estado = inject(DeclaracionEstado);
  private readonly api = inject(SeccionesService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly clave = toSignal(this.route.paramMap.pipe(map((p) => p.get('clave') ?? '')), {
    initialValue: this.route.snapshot.paramMap.get('clave') ?? '',
  });

  protected readonly menu = computed(() =>
    this.estado.secciones().find((s) => s.clave === this.clave()),
  );
  protected readonly config = computed<ConfigSeccion | null>(
    () => CONFIG_SECCIONES[this.clave()] ?? null,
  );
  protected readonly multiple = computed(() => this.menu()?.cardinalidad === 'multiple');
  /** Id del registro de una sección única ya guardada (para sus listas anidadas). */
  protected readonly registroUnicoId = computed(() => {
    const id = this.datos()?.registros?.[0]?.['id'];
    return typeof id === 'number' ? id : null;
  });
  /** Mientras no llega el menú no se sabe si existe; solo se declara «pronto» con el menú cargado. */
  protected readonly noDisponible = computed(() => {
    if (this.estado.cargando() || this.estado.secciones().length === 0) return false;
    const m = this.menu();
    return !m || !m.disponible || !this.config();
  });

  protected readonly datos = signal<DatosSeccion | null>(null);
  protected readonly cargando = signal(false);
  protected readonly errorCarga = signal(false);
  protected readonly guardando = signal(false);
  protected readonly erroresServidor = signal<string[]>([]);

  protected readonly registroEnEdicion = signal<RegistroSeccion | null>(null);
  /** Registro enviado cuya baja espera el motivo (modal). */
  protected readonly bajaPendiente = signal<RegistroSeccion | null>(null);
  /** Petición en curso del switch «Ninguno». */
  protected readonly procesandoNinguno = signal(false);

  protected readonly soloLectura = computed(
    () => !(this.datos()?.editable ?? false) || this.estado.resumen()?.editable === false,
  );
  protected readonly tipoMovimientoId = computed(
    () => this.estado.resumen()?.tipoMovimientoId ?? null,
  );

  // Formulario dirigido por la config: campos, grupos, visibilidad, dependientes y calculados.
  protected readonly formulario = new FormularioDinamico(
    {
      config: () => this.config(),
      tipoMovimientoId: () => this.tipoMovimientoId(),
      soloLectura: () => this.soloLectura(),
      opcionesDe: (catalogo, padreId) => this.api.catalogoDependiente(catalogo, padreId),
      alFallarOpciones: () => this.toast.errorHttp(null, 'No se pudieron cargar las opciones.'),
    },
    this.destroyRef,
  );
  protected readonly form = this.formulario.form;
  protected readonly textoIncompleto = 'Completa los campos obligatorios para continuar.';

  protected readonly siguiente = computed(() => this.estado.siguiente(this.clave()));
  protected readonly anterior = computed(() => this.estado.anterior(this.clave()));
  protected readonly registrosVigentes = computed(() => this.datos()?.registros ?? []);
  /** Lista con «Sí» elegido y sin registros: el botón de avanzar se ve apagado. */
  protected readonly listaPendiente = computed(
    () => !this.soloLectura() && !this.datos()?.ninguno && this.registrosVigentes().length === 0,
  );
  protected readonly textoListaPendiente = 'Agrega al menos un registro o elige «No».';
  protected readonly motivos = computed(() => this.datos()?.catalogos['motivosBaja'] ?? []);
  protected readonly subtitulo = computed(() => {
    const c = this.config();
    return c ? textoPorTipo(c.subtituloPorTipo, c.subtitulo, this.tipoMovimientoId()) : undefined;
  });
  /** El aviso se ve con formulario: siempre en secciones únicas; en lista, ya cargada y sin «No». */
  protected readonly mostrarAviso = computed(() =>
    this.multiple() ? !!this.datos() && !this.datos()?.ninguno : true,
  );
  protected readonly instrucciones = computed(() => {
    const c = this.config();
    return c
      ? textoPorTipo(c.instruccionesPorTipo, c.instrucciones, this.tipoMovimientoId())
      : undefined;
  });

  constructor() {
    effect(() => {
      const id = this.estado.declaracionId();
      const clave = this.clave();
      // No se consulta una sección que el menú marca como no disponible.
      const disponible = this.menu()?.disponible !== false;
      if (id !== null && clave && this.config() && disponible) {
        untracked(() => this.cargar(id, clave));
      }
    });
  }

  private cargar(id: number, clave: string): void {
    // Lo que hubiera en el formulario ya se guardó o se descartó.
    this.form().markAsPristine();
    this.cargando.set(true);
    this.errorCarga.set(false);
    this.erroresServidor.set([]);
    this.datos.set(null);
    this.api.obtener(id, clave).subscribe({
      next: (datos) => {
        this.datos.set(datos);
        this.cargando.set(false);
        // En secciones únicas el formulario se rellena con el registro existente.
        this.formulario.preparar(this.multiple() ? null : datos.registros[0]);
        // En listas el formulario queda abierto y limpio para capturar un registro nuevo.
        if (this.multiple()) {
          this.registroEnEdicion.set(null);
          this.formulario.vaciar(true);
        }
      },
      error: () => {
        this.cargando.set(false);
        this.errorCarga.set(true);
      },
    });
  }

  // ----- Cambios sin guardar ---------------------------------------------------

  /**
   * Antes de abandonar lo capturado (cambiar de sección, editar otro registro…): sin cambios deja
   * pasar; con cambios pregunta. No limpia nada: si la acción no se completa, se vuelve a preguntar.
   */
  confirmarDescarte(): boolean | Promise<boolean> {
    if (this.soloLectura() || !this.form().dirty) return true;
    return this.confirmacion.confirmar({
      titulo: 'Cambios sin guardar',
      mensaje: 'Lo que capturaste no se ha guardado y se perderá.',
      textoConfirmar: 'Descartar',
      textoCancelar: 'Seguir capturando',
      tipo: 'advertencia',
    });
  }

  // ----- Guardado ---------------------------------------------------------------

  protected guardarUnico(): void {
    const id = this.estado.declaracionId();
    const config = this.config();
    if (id === null || !config || this.guardando() || this.soloLectura()) return;
    if (this.form().invalid) {
      this.form().markAllAsTouched();
      return;
    }
    this.guardando.set(true);
    this.erroresServidor.set([]);
    this.api.guardarUnico(id, config.clave, this.formulario.valores()).subscribe({
      next: () => {
        this.guardando.set(false);
        // Ya quedó guardado: sin esto el guard de salida preguntaría por «cambios sin guardar».
        this.form().markAsPristine();
        this.toast.success('Sección guardada.');
        this.estado.recargarSecciones();
        const sig = this.siguiente();
        void this.router.navigate(sig ? ['/declaraciones', id, sig.clave] : ['/declaraciones', id]);
      },
      error: (err: HttpErrorResponse) => this.alFallar(err, 'No se pudo guardar la sección.'),
    });
  }

  protected guardarRegistro(): void {
    const id = this.estado.declaracionId();
    const config = this.config();
    if (id === null || !config || this.guardando() || this.soloLectura()) return;
    if (this.form().invalid) {
      this.form().markAllAsTouched();
      return;
    }
    this.guardando.set(true);
    this.erroresServidor.set([]);
    const valores = this.formulario.valores();
    const editando = this.registroEnEdicion();
    const peticion = editando?.id
      ? this.api.actualizar(id, config.clave, editando.id, valores)
      : this.api.agregar(id, config.clave, valores);
    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.form().markAsPristine();
        this.toast.success('Registro guardado.');
        this.estado.recargarSecciones();
        this.cargar(id, config.clave);
      },
      error: (err: HttpErrorResponse) => this.alFallar(err, 'No se pudo guardar el registro.'),
    });
  }

  private alFallar(err: HttpErrorResponse, respaldo: string): void {
    this.guardando.set(false);
    const mensajes = err.error?.message;
    if (err.status === 400 && Array.isArray(mensajes)) this.erroresServidor.set(mensajes);
    else if (err.status === 400 && typeof mensajes === 'string')
      this.erroresServidor.set([mensajes]);
    this.toast.errorHttp(err, mensajeDeError(err) ?? respaldo);
  }

  // ----- Secciones múltiples ---------------------------------------------------

  /** Pasa el registro al formulario en línea para editarlo. */
  protected async editar(registro: RegistroSeccion): Promise<void> {
    if (!(await this.confirmarDescarte())) return;
    this.registroEnEdicion.set(registro);
    this.erroresServidor.set([]);
    this.formulario.vaciar();
    this.formulario.rellenar(registro);
    this.formulario.sincronizar();
    setTimeout(() =>
      document.getElementById('captura')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  }

  /** Deja de editar y vuelve el formulario a un registro nuevo vacío. */
  protected cancelarEdicion(): void {
    if (this.guardando()) return;
    this.registroEnEdicion.set(null);
    this.erroresServidor.set([]);
    this.formulario.vaciar(true);
  }

  protected async darDeBaja(registro: RegistroSeccion): Promise<void> {
    const id = this.estado.declaracionId();
    const config = this.config();
    if (id === null || !config || !registro.id) return;
    if (!(await this.confirmarDescarte())) return;
    // Registro ya enviado (y sección con catálogo de motivos): pide el motivo en un modal.
    if (registro.enviado && this.motivos().length > 0) {
      this.erroresServidor.set([]);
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
            this.api
              .baja(id, config.clave, registroId)
              .subscribe({ next: () => resolver(), error: rechazar }),
          ),
      });
      if (!confirmado) return;
      this.toast.success('Registro dado de baja.');
      this.estado.recargarSecciones();
      this.cargar(id, config.clave);
    } catch (error) {
      this.toast.errorHttp(error, 'No se pudo dar de baja el registro.');
    }
  }

  /** Confirma la baja de un registro enviado con su motivo. */
  protected confirmarBaja(motivo: MotivoBajaPeticion): void {
    const id = this.estado.declaracionId();
    const config = this.config();
    const registro = this.bajaPendiente();
    if (id === null || !config || !registro?.id || this.guardando()) return;
    this.guardando.set(true);
    this.erroresServidor.set([]);
    this.api.baja(id, config.clave, registro.id, motivo).subscribe({
      next: () => {
        this.guardando.set(false);
        this.bajaPendiente.set(null);
        this.toast.success('Registro dado de baja.');
        this.estado.recargarSecciones();
        this.cargar(id, config.clave);
      },
      error: (err: HttpErrorResponse) => this.alFallar(err, 'No se pudo dar de baja el registro.'),
    });
  }

  protected cerrarBaja(): void {
    if (!this.guardando()) this.bajaPendiente.set(null);
  }

  /** Pastilla Sí / No («No» guarda la marca «Ninguno»): elegir la opción que ya está activa no hace nada. */
  protected async elegirNinguno(ninguno: boolean): Promise<void> {
    if (this.soloLectura() || this.procesandoNinguno()) return;
    if (ninguno === !!this.datos()?.ninguno) return;
    if (ninguno) {
      // Marcar «Ninguno» recarga y vacía el formulario: antes se pregunta por lo capturado.
      if (!(await this.confirmarDescarte())) return;
      this.marcarNinguno();
    } else this.quitarNinguno();
  }

  private quitarNinguno(): void {
    const id = this.estado.declaracionId();
    const config = this.config();
    if (id === null || !config) return;
    this.procesandoNinguno.set(true);
    this.api.quitarNinguno(id, config.clave).subscribe({
      next: () => {
        this.procesandoNinguno.set(false);
        this.estado.recargarSecciones();
        this.cargar(id, config.clave);
      },
      error: (error: unknown) => {
        this.procesandoNinguno.set(false);
        this.toast.errorHttp(error, 'No se pudo quitar la marca «Ninguno».');
      },
    });
  }

  /** «Ninguno» se marca directo, sin confirmar: se deshace eligiendo «Sí». */
  private marcarNinguno(): void {
    const id = this.estado.declaracionId();
    const config = this.config();
    if (id === null || !config) return;
    this.procesandoNinguno.set(true);
    this.api.marcarNinguno(id, config.clave).subscribe({
      next: () => {
        this.procesandoNinguno.set(false);
        this.estado.recargarSecciones();
        this.cargar(id, config.clave);
      },
      error: (error: unknown) => {
        this.procesandoNinguno.set(false);
        this.toast.errorHttp(error, 'No se pudo marcar la sección como ninguno.');
      },
    });
  }

  protected tipoOperacion = estadoOperacion;

  protected esBaja(registro: RegistroSeccion): boolean {
    return registro.tipoOperacionId === TIPO_BAJA;
  }

  /** Texto de una celda: para los select y radio se muestra el nombre de la opción. */
  protected celda(registro: RegistroSeccion, campo: string): string {
    const config = this.config();
    const definicion = config ? todosLosCampos(config).find((c) => c.nombre === campo) : undefined;
    return textoCelda(
      registro,
      definicion,
      campo,
      this.datos()?.catalogos,
      this.formulario.dependientes(),
    );
  }
}
