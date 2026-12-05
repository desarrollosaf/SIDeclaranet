import { NgTemplateOutlet } from '@angular/common';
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
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { distinctUntilChanged, map } from 'rxjs';
import {
  DatosSeccion,
  OpcionCatalogo,
  RegistroSeccion,
  SeccionesService,
} from '../../../core/services/secciones.service';
import { ToastService } from '../../../core/services/toast.service';
import { ChipEstatus } from '../../../shared/ag-grid/chip-estatus';
import { EstadoVisual } from '../../../shared/ag-grid/estado-celda';
import { Ayuda } from '../../../shared/ayuda/ayuda';
import { ConfirmacionService } from '../../../shared/confirmacion/confirmacion.service';
import { TablaSkeleton } from '../../../shared/estado/tabla-skeleton';
import { Icono } from '../../../shared/icono/icono';
import { Mayusculas } from '../../../shared/mayusculas/mayusculas';
import { Modal } from '../../../shared/modal/modal';
import { mensajeDeError } from '../../../shared/utils/descarga';
import { DeclaracionEstado } from '../declaracion-estado';
import { CONFIG_SECCIONES, CampoSeccion, ConfigSeccion } from '../secciones';
import { crearGrupo, sincronizarVisibilidad, valoresParaEnviar } from './formulario-seccion';

const TIPOS_OPERACION: Record<number, EstadoVisual> = {
  1: { texto: 'Agregar', tono: 'ok' },
  2: { texto: 'Modificar', tono: 'info' },
  3: { texto: 'Sin cambios', tono: 'neutro' },
  4: { texto: 'Baja', tono: 'error' },
};
const TIPO_BAJA = 4;

/** Sección genérica de la declaración: formulario único o lista de registros según la config. */
@Component({
  selector: 'app-seccion',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NgTemplateOutlet,
    Ayuda,
    ChipEstatus,
    Icono,
    Mayusculas,
    Modal,
    TablaSkeleton,
  ],
  templateUrl: './seccion.html',
  styleUrl: './seccion.scss',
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
  protected readonly form = signal<FormGroup>(new FormGroup({}));
  protected readonly ocultos = signal<ReadonlySet<string>>(new Set());
  protected readonly opcionesDependientes = signal<Record<string, OpcionCatalogo[]>>({});

  protected readonly modalAbierto = signal(false);
  protected readonly registroEnEdicion = signal<RegistroSeccion | null>(null);

  protected readonly soloLectura = computed(
    () => !(this.datos()?.editable ?? false) || this.estado.resumen()?.editable === false,
  );
  protected readonly tipoMovimientoId = computed(
    () => this.estado.resumen()?.tipoMovimientoId ?? null,
  );
  protected readonly siguiente = computed(() => this.estado.siguiente(this.clave()));
  protected readonly camposVisibles = computed(() =>
    (this.config()?.campos ?? []).filter((c) => !this.ocultos().has(c.nombre)),
  );
  protected readonly registrosVigentes = computed(() => this.datos()?.registros ?? []);

  private rellenando = false;
  private suscripcionForm?: { unsubscribe(): void };

  constructor() {
    effect(() => {
      const id = this.estado.declaracionId();
      const clave = this.clave();
      if (id !== null && clave && this.config()) untracked(() => this.cargar(id, clave));
    });
  }

  private cargar(id: number, clave: string): void {
    this.cargando.set(true);
    this.errorCarga.set(false);
    this.erroresServidor.set([]);
    this.datos.set(null);
    this.api.obtener(id, clave).subscribe({
      next: (datos) => {
        this.datos.set(datos);
        this.cargando.set(false);
        this.prepararFormulario(datos);
      },
      error: () => {
        this.cargando.set(false);
        this.errorCarga.set(true);
      },
    });
  }

  /** Construye el formulario; en secciones únicas lo rellena con el registro existente. */
  private prepararFormulario(datos: DatosSeccion): void {
    const config = this.config();
    if (!config) return;
    const grupo = crearGrupo(config.campos);
    this.form.set(grupo);
    this.opcionesDependientes.set({});
    this.suscripcionForm?.unsubscribe();

    this.enlazarDependientes(grupo, config.campos);
    if (!this.multiple() && datos.registros[0]) this.rellenar(datos.registros[0]);
    this.sincronizar();
    this.suscripcionForm = grupo.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.sincronizar());
    if (this.soloLectura()) grupo.disable({ emitEvent: false });
  }

  private sincronizar(): void {
    const config = this.config();
    if (!config) return;
    this.ocultos.set(
      sincronizarVisibilidad(
        this.form(),
        config.campos,
        this.tipoMovimientoId(),
        this.soloLectura(),
      ),
    );
  }

  /** Recarga los selects dependientes (municipios) al cambiar el campo padre y limpia su valor. */
  private enlazarDependientes(grupo: FormGroup, campos: CampoSeccion[]): void {
    for (const campo of campos.filter((c) => c.dependiente)) {
      const padre = grupo.controls[campo.dependiente!.campo];
      const hijo = grupo.controls[campo.nombre];
      if (!padre || !hijo) continue;
      padre.valueChanges
        .pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
        .subscribe((valor) => {
          if (this.rellenando) return;
          hijo.setValue(null);
          this.opcionesDependientes.update((o) => ({ ...o, [campo.nombre]: [] }));
          if (valor) this.cargarOpciones(campo, Number(valor));
        });
    }
  }

  /** Rellena el formulario con un registro sin limpiar los selects dependientes. */
  private rellenar(registro: RegistroSeccion): void {
    const config = this.config();
    const grupo = this.form();
    this.rellenando = true;
    grupo.patchValue(registro);
    this.rellenando = false;
    for (const campo of config?.campos.filter((c) => c.dependiente) ?? []) {
      const padre = grupo.controls[campo.dependiente!.campo]?.value;
      if (padre) this.cargarOpciones(campo, Number(padre));
    }
  }

  private cargarOpciones(campo: CampoSeccion, padreId: number): void {
    this.api.municipios(padreId).subscribe({
      next: (opciones) =>
        this.opcionesDependientes.update((o) => ({ ...o, [campo.nombre]: opciones })),
      error: () => this.toast.errorHttp(null, 'No se pudieron cargar las opciones.'),
    });
  }

  protected opciones(campo: CampoSeccion): OpcionCatalogo[] {
    if (campo.dependiente) return this.opcionesDependientes()[campo.nombre] ?? [];
    return this.datos()?.catalogos[campo.catalogo ?? campo.nombre] ?? [];
  }

  protected valorFijo(campo: CampoSeccion): string {
    return this.datos()?.fijos?.[campo.fijo ?? campo.nombre] ?? '';
  }

  protected invalido(nombre: string): boolean {
    const c = this.form().controls[nombre];
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  protected mensajeError(campo: CampoSeccion): string {
    const errores = this.form().controls[campo.nombre]?.errors;
    if (!errores) return '';
    if (errores['required']) return 'Este campo es obligatorio.';
    if (errores['email']) return 'Captura un correo válido, por ejemplo nombre@dominio.com.';
    if (errores['pattern']) return campo.mensajePatron ?? 'El formato no es válido.';
    if (errores['maxlength']) return `Máximo ${campo.maxLength} caracteres.`;
    if (errores['sinEtiquetas']) return String(errores['sinEtiquetas']);
    return 'El valor no es válido.';
  }

  protected anchoClase(campo: CampoSeccion): string {
    return campo.ancho && campo.ancho !== 'normal' ? `campo--${campo.ancho}` : '';
  }

  protected mayusculas(campo: CampoSeccion): boolean {
    return campo.mayusculas ?? (campo.tipo === 'texto' || campo.tipo === 'textarea');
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
    const valores = valoresParaEnviar(this.form(), config.campos, this.ocultos() as Set<string>);
    this.api.guardarUnico(id, config.clave, valores).subscribe({
      next: () => {
        this.guardando.set(false);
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
    const valores = valoresParaEnviar(this.form(), config.campos, this.ocultos() as Set<string>);
    const editando = this.registroEnEdicion();
    const peticion = editando?.id
      ? this.api.actualizar(id, config.clave, editando.id, valores)
      : this.api.agregar(id, config.clave, valores);
    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.modalAbierto.set(false);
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

  protected agregar(): void {
    const config = this.config();
    if (!config) return;
    this.registroEnEdicion.set(null);
    this.erroresServidor.set([]);
    this.form().reset();
    this.opcionesDependientes.set({});
    this.sincronizar();
    this.modalAbierto.set(true);
  }

  protected editar(registro: RegistroSeccion): void {
    this.registroEnEdicion.set(registro);
    this.erroresServidor.set([]);
    this.form().reset();
    this.rellenar(registro);
    this.sincronizar();
    this.modalAbierto.set(true);
  }

  protected cerrarModal(): void {
    if (!this.guardando()) this.modalAbierto.set(false);
  }

  protected async darDeBaja(registro: RegistroSeccion): Promise<void> {
    const id = this.estado.declaracionId();
    const config = this.config();
    if (id === null || !config || !registro.id) return;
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

  protected async marcarNinguno(): Promise<void> {
    const id = this.estado.declaracionId();
    const config = this.config();
    if (id === null || !config) return;
    try {
      const confirmado = await this.confirmacion.confirmar({
        titulo: 'Marcar como ninguno',
        mensaje: '¿Confirmas que no tienes nada que declarar en esta sección?',
        textoConfirmar: 'Sí, ninguno',
        alConfirmar: () =>
          new Promise<void>((resolver, rechazar) =>
            this.api
              .marcarNinguno(id, config.clave)
              .subscribe({ next: () => resolver(), error: rechazar }),
          ),
      });
      if (!confirmado) return;
      this.toast.success('Sección marcada como ninguno.');
      this.estado.recargarSecciones();
      this.cargar(id, config.clave);
    } catch (error) {
      this.toast.errorHttp(error, 'No se pudo marcar la sección como ninguno.');
    }
  }

  protected tipoOperacion(registro: RegistroSeccion): EstadoVisual {
    return TIPOS_OPERACION[registro.tipoOperacionId ?? 0] ?? { texto: '—', tono: 'neutro' };
  }

  protected esBaja(registro: RegistroSeccion): boolean {
    return registro.tipoOperacionId === TIPO_BAJA;
  }

  /** Texto de una celda: para los select se muestra el nombre del catálogo. */
  protected celda(registro: RegistroSeccion, campo: string): string {
    const definicion = this.config()?.campos.find((c) => c.nombre === campo);
    const valor = registro[campo];
    if (valor === null || valor === undefined || valor === '') return '—';
    if (definicion?.tipo === 'select') {
      return this.opciones(definicion).find((o) => o.id === Number(valor))?.nombre ?? String(valor);
    }
    return String(valor);
  }
}
