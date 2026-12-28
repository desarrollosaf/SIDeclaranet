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
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, map } from 'rxjs';
import {
  DatosSeccion,
  MotivoBajaPeticion,
  RegistroSeccion,
  SeccionesService,
} from '../../../core/services/secciones.service';
import { ToastService } from '../../../core/services/toast.service';
import { Ayuda } from '../../../shared/ayuda/ayuda';
import { ConfirmacionService } from '../../../shared/confirmacion/confirmacion.service';
import { Icono } from '../../../shared/icono/icono';
import { TablaSkeleton } from '../../../shared/estado/tabla-skeleton';
import { mensajeDeError } from '../../../shared/utils/descarga';
import { DeclaracionEstado } from '../declaracion-estado';
import {
  CONFIG_SECCIONES,
  CampoSeccion,
  ConfigSeccion,
  condiciones,
  cumpleCondicion,
  textoPorTipo,
  todosLosCampos,
} from '../secciones';
import { CamposFormulario, OpcionRadio } from './campos-formulario';
import { FichasRegistros, subtituloFicha, tituloFicha } from './fichas-registros';
import { FormularioDinamico } from './formulario-dinamico';
import { camposConDatosQueSeBorrarian, textoCelda, textoOpcionRadio } from './formulario-seccion';
import { FinDeclaracion } from './fin-declaracion';
import { ModalBaja } from './modal-baja';
import { SubLista } from './sub-lista';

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
    FichasRegistros,
    FinDeclaracion,
    Icono,
    ModalBaja,
    SubLista,
    TablaSkeleton,
  ],
  host: { '(window:beforeunload)': 'antesDeSalir($event)' },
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

  /** Se incrementa al cambiar de sección: las respuestas viejas comparan y no tocan la pantalla. */
  private lugar = 0;
  private cargaActual: Subscription | null = null;

  private readonly clave = toSignal(this.route.paramMap.pipe(map((p) => p.get('clave') ?? '')), {
    initialValue: this.route.snapshot.paramMap.get('clave') ?? '',
  });

  protected readonly menu = computed(() =>
    this.estado.secciones().find((s) => s.clave === this.clave()),
  );
  protected readonly config = computed<ConfigSeccion | null>(
    () => CONFIG_SECCIONES[this.clave()] ?? null,
  );
  /** Primitivo: cambia solo cuando el menú trae (o corrige) la sección, no con cada recarga. */
  private readonly cardinalidad = computed(() => this.menu()?.cardinalidad);
  protected readonly multiple = computed(() => this.cardinalidad() === 'multiple');
  /**
   * Se puede pedir la sección cuando el menú ya la trae y está disponible; si el menú falló o vino
   * vacío se intenta igual (la pantalla no se queda esperando). Booleano: no depende del objeto.
   */
  private readonly cargable = computed(() => {
    const m = this.menu();
    if (m) return m.disponible !== false;
    return this.estado.secciones().length === 0 && !this.estado.cargando();
  });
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
  /** El usuario abrió el formulario de captura («Agregar registro» o «Editar»). */
  protected readonly capturaAbierta = signal(false);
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
  /** Hay una petición de guardado o de «Ninguno» en curso: nada se edita ni se reenvía. */
  protected readonly ocupado = computed(() => this.guardando() || this.procesandoNinguno());
  protected readonly textoIncompleto = 'Completa los campos obligatorios para continuar.';

  /** Punto de la ayuda que es sublista del anterior (arreglo), o null si es un punto normal. */
  protected sublista<T>(texto: string | T[]): T[] | null {
    return Array.isArray(texto) ? texto : null;
  }

  protected readonly siguiente = computed(() => this.estado.siguiente(this.clave()));
  protected readonly anterior = computed(() => this.estado.anterior(this.clave()));
  protected readonly registrosVigentes = computed(() => this.datos()?.registros ?? []);
  /** Lista con «Sí» elegido y sin registros: el botón de avanzar se ve apagado. */
  /** El usuario ya eligió «Sí» en esta visita (sin registros todavía): se abre el formulario. */
  protected readonly eligioSi = signal(false);
  /**
   * Respuesta de una lista: con registros es «Sí», con la marca «Ninguno» es «No»; sin ninguno de
   * los dos no hay respuesta, salvo que ya se haya elegido «Sí» en esta visita.
   */
  protected readonly respuesta = computed<'si' | 'no' | null>(() => {
    const datos = this.datos();
    if (!datos) return null;
    if (datos.ninguno) return 'no';
    return this.registrosVigentes().length > 0 || this.eligioSi() ? 'si' : null;
  });
  /**
   * El formulario de una lista se ve cuando el usuario lo abrió o cuando con «Sí» aún no hay
   * registros que mostrar.
   */
  protected readonly mostrarCaptura = computed(
    () =>
      !this.soloLectura() &&
      this.respuesta() === 'si' &&
      (this.capturaAbierta() || this.registrosVigentes().length === 0),
  );
  /**
   * Vista de un solo registro (formulario con barra de contexto): hay formulario abierto y también
   * registros que listar. Sin registros el formulario comparte pantalla con la pregunta.
   */
  protected readonly vistaRegistro = computed(
    () => this.mostrarCaptura() && this.registrosVigentes().length > 0,
  );
  protected readonly textoContexto = computed(() => {
    const editando = this.registroEnEdicion();
    if (!editando) return 'Nuevo registro';
    const lista = this.registrosVigentes();
    const posicion = lista.findIndex((r) => r.id === editando.id) + 1;
    const titulo = this.tituloFicha(editando);
    return posicion > 0
      ? `Editando ${posicion} de ${lista.length}: ${titulo}`
      : `Editando: ${titulo}`;
  });
  /** Lista editable sin respuesta o con «Sí» y sin registros: «Siguiente» se ve apagado. */
  protected readonly listaPendiente = computed(
    () =>
      !this.soloLectura() &&
      this.multiple() &&
      this.respuesta() !== 'no' &&
      this.registrosVigentes().length === 0,
  );
  protected readonly textoListaPendiente = computed(() =>
    this.respuesta() === null
      ? 'Pulsa «Agregar» o «Ninguno» para continuar.'
      : 'Guarda al menos un registro o pulsa «Ninguno».',
  );
  /** Renglones «Agregar» / «Ninguno» de la lista según su estado. */
  protected readonly leyendas = computed<LineaLeyenda[]>(() => {
    const t = { ...LEYENDAS_GENERICAS, ...this.config()?.leyendas };
    if (this.respuesta() === 'no')
      return [
        { accion: 'agregar', texto: t.agregar },
        { accion: 'ninguno', texto: SIN_INFORMACION, elegido: true },
      ];
    if (this.registrosVigentes().length > 0) return [{ accion: 'agregar', texto: t.conRegistros }];
    return [
      { accion: 'agregar', texto: t.agregar },
      { accion: 'ninguno', texto: t.ninguno },
    ];
  });
  protected readonly motivos = computed(() => this.datos()?.catalogos['motivosBaja'] ?? []);
  protected readonly subtitulo = computed(() => {
    const c = this.config();
    return c ? textoPorTipo(c.subtituloPorTipo, c.subtitulo, this.tipoMovimientoId()) : undefined;
  });
  /** El aviso se ve con formulario: siempre en secciones únicas; en lista, ya cargada y sin «No». */
  protected readonly mostrarAviso = computed(
    () => this.textosVisibles() && (this.multiple() ? this.respuesta() === 'si' : true),
  );
  /** Con `textosSi`, instrucciones y aviso solo se ven cuando se cumple la condición (reactivo al formulario). */
  private readonly textosVisibles = computed(() => {
    const condicion = this.config()?.textosSi;
    if (!condicion) return true;
    const valores = this.formulario.valoresActuales();
    return condiciones(condicion).every((c) => cumpleCondicion(c, valores));
  });
  /**
   * En listas, como el viejo, las instrucciones solo se ven mientras no hay registros y no se está
   * capturando uno.
   */
  protected readonly instruccionesVisibles = computed(
    () => !this.multiple() || (this.registrosVigentes().length === 0 && !this.mostrarCaptura()),
  );
  protected readonly instrucciones = computed(() => {
    const c = this.config();
    if (!c || !this.textosVisibles() || !this.instruccionesVisibles()) return undefined;
    return textoPorTipo(c.instruccionesPorTipo, c.instrucciones, this.tipoMovimientoId());
  });

  constructor() {
    // Al salir de la pantalla, lo que responda después no debe navegar ni pedir nada.
    this.destroyRef.onDestroy(() => this.lugar++);
    effect(() => {
      const id = this.estado.declaracionId();
      const clave = this.clave();
      // Solo valores primitivos: actualizar el menú (otro objeto) no debe recargar la sección.
      const cargable = this.cargable();
      this.cardinalidad(); // al llegar, el formulario se prepara con el tipo correcto
      untracked(() => {
        this.reiniciar();
        if (id !== null && clave && this.config() && cargable) this.cargar(id, clave);
      });
    });
  }

  /** Cambió la sección (o su tipo): lo pendiente de la anterior ya no debe tocar la pantalla. */
  private reiniciar(): void {
    this.lugar++;
    this.cargaActual?.unsubscribe();
    this.cargaActual = null;
    this.guardando.set(false);
    this.procesandoNinguno.set(false);
    this.registroEnEdicion.set(null);
    this.capturaAbierta.set(false);
    this.bajaPendiente.set(null);
    this.eligioSi.set(false);
  }

  private cargar(id: number, clave: string): void {
    // Lo que hubiera en el formulario ya se guardó o se descartó.
    this.form().markAsPristine();
    this.cargaActual?.unsubscribe();
    this.cargando.set(true);
    this.errorCarga.set(false);
    this.erroresServidor.set([]);
    this.datos.set(null);
    this.cargaActual = this.api
      .obtener(id, clave)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (datos) => {
          this.datos.set(datos);
          if (datos.ninguno) this.eligioSi.set(false);
          this.cargando.set(false);
          // En secciones únicas el formulario se rellena con el registro existente.
          this.formulario.preparar(this.multiple() ? null : datos.registros[0]);
          // En listas el formulario queda cerrado y limpio (se abre solo si no hay registros).
          if (this.multiple()) {
            this.registroEnEdicion.set(null);
            this.capturaAbierta.set(false);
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

  /** Cerrar o recargar la pestaña con lo capturado sin guardar: el navegador pide confirmación. */
  protected antesDeSalir(evento: BeforeUnloadEvent): void {
    if (!this.soloLectura() && this.form().dirty) evento.preventDefault();
  }

  /**
   * Un radio que dejaría campos ocultos con datos pregunta antes de aplicar el cambio: devuelve
   * null si no hay nada que perder o la promesa de la respuesta.
   */
  protected readonly confirmarRadio = (
    campo: CampoSeccion,
    opcion: OpcionRadio,
  ): Promise<boolean> | null => {
    if (campo.sinConfirmar) return null;
    const perdidos = camposConDatosQueSeBorrarian(
      this.form(),
      this.formulario.campos(),
      this.tipoMovimientoId(),
      campo.nombre,
      opcion.id,
    );
    if (perdidos.length === 0) return null;
    const lugar = this.lugar;
    const texto = textoOpcionRadio(opcion.nombre);
    return this.confirmacion
      .confirmar({
        titulo: `Cambiar a «${texto}»`,
        mensaje: 'Se borrará la información que capturaste en esta sección.',
        textoConfirmar: `Cambiar a ${texto}`,
        textoCancelar: 'Conservar',
        tipo: 'advertencia',
      })
      .then((aceptado) => aceptado && lugar === this.lugar);
  };

  // ----- Guardado ---------------------------------------------------------------

  protected guardarUnico(): void {
    const id = this.estado.declaracionId();
    const config = this.config();
    if (id === null || !config || this.guardando() || this.procesandoNinguno()) return;
    if (this.soloLectura()) return;
    if (this.form().invalid) {
      this.form().markAllAsTouched();
      return;
    }
    const lugar = this.lugar;
    this.guardando.set(true);
    this.erroresServidor.set([]);
    this.api.guardarUnico(id, config.clave, this.formulario.valores()).subscribe({
      next: () => {
        this.toast.success('Sección guardada.');
        this.estado.recargarSecciones();
        // Si el usuario ya se fue a otra sección, no se le navega ni se toca su pantalla.
        if (lugar !== this.lugar) return;
        this.guardando.set(false);
        // Ya quedó guardado: sin esto el guard de salida preguntaría por «cambios sin guardar».
        this.form().markAsPristine();
        const sig = this.siguiente();
        void this.router.navigate(sig ? ['/declaraciones', id, sig.clave] : ['/declaraciones', id]);
      },
      error: (err: HttpErrorResponse) =>
        this.alFallar(err, 'No se pudo guardar la sección.', lugar),
    });
  }

  protected guardarRegistro(): void {
    const id = this.estado.declaracionId();
    const config = this.config();
    if (id === null || !config || this.guardando() || this.procesandoNinguno()) return;
    if (this.soloLectura()) return;
    if (this.form().invalid) {
      this.form().markAllAsTouched();
      return;
    }
    const lugar = this.lugar;
    this.guardando.set(true);
    this.erroresServidor.set([]);
    const valores = this.formulario.valores();
    const editando = this.registroEnEdicion();
    const peticion = editando?.id
      ? this.api.actualizar(id, config.clave, editando.id, valores)
      : this.api.agregar(id, config.clave, valores);
    peticion.subscribe({
      next: () => {
        this.toast.success('Registro guardado.');
        this.estado.recargarSecciones();
        if (lugar !== this.lugar) return;
        this.guardando.set(false);
        this.form().markAsPristine();
        this.cargar(id, config.clave);
        this.irAlInicio();
      },
      error: (err: HttpErrorResponse) =>
        this.alFallar(err, 'No se pudo guardar el registro.', lugar),
    });
  }

  /** El aviso siempre sale; los errores y banderas solo se tocan si la sección sigue siendo la misma. */
  private alFallar(err: HttpErrorResponse, respaldo: string, lugar: number): void {
    if (lugar === this.lugar) {
      this.guardando.set(false);
      const mensajes = err.error?.message;
      if (err.status === 400 && Array.isArray(mensajes)) this.erroresServidor.set(mensajes);
      else if (err.status === 400 && typeof mensajes === 'string')
        this.erroresServidor.set([mensajes]);
    }
    this.toast.errorHttp(err, mensajeDeError(err) ?? respaldo);
  }

  // ----- Secciones múltiples ---------------------------------------------------

  /** Al cambiar de vista (lista ↔ registro) se vuelve al inicio de la sección. */
  private irAlInicio(): void {
    setTimeout(() => {
      const intro = document.querySelector<HTMLElement>('.seccion__intro');
      if (intro) desplazarHasta(intro);
    });
  }

  /** Abre el formulario limpio para un registro nuevo (pregunta si hay algo sin guardar). */
  protected async agregar(): Promise<void> {
    if (this.guardando() || this.procesandoNinguno()) return;
    const lugar = this.lugar;
    if (!(await this.confirmarDescarte()) || lugar !== this.lugar) return;
    this.registroEnEdicion.set(null);
    this.erroresServidor.set([]);
    this.formulario.vaciar(true);
    this.capturaAbierta.set(true);
    this.irAlInicio();
  }

  /** Pasa el registro al formulario para editarlo. */
  protected async editar(registro: RegistroSeccion): Promise<void> {
    if (this.guardando() || this.procesandoNinguno()) return;
    const lugar = this.lugar;
    if (!(await this.confirmarDescarte()) || lugar !== this.lugar) return;
    this.registroEnEdicion.set(registro);
    this.erroresServidor.set([]);
    this.formulario.vaciar();
    this.formulario.rellenar(registro);
    this.formulario.sincronizar();
    this.formulario.marcarPendientes();
    this.capturaAbierta.set(true);
    this.irAlInicio();
  }

  /** Cierra el formulario y descarta lo capturado (pregunta si hay cambios). */
  protected async cancelarCaptura(): Promise<void> {
    if (this.guardando()) return;
    const lugar = this.lugar;
    if (!(await this.confirmarDescarte()) || lugar !== this.lugar) return;
    this.registroEnEdicion.set(null);
    this.erroresServidor.set([]);
    this.formulario.vaciar(true);
    this.capturaAbierta.set(false);
    // Sin registros, «Cancelar» regresa a las leyendas de «Agregar» / «Ninguno».
    if (this.registrosVigentes().length === 0) this.eligioSi.set(false);
    this.irAlInicio();
  }

  protected async darDeBaja(registro: RegistroSeccion): Promise<void> {
    const id = this.estado.declaracionId();
    const config = this.config();
    if (id === null || !config || !registro.id) return;
    if (this.guardando() || this.procesandoNinguno()) return;
    const lugar = this.lugar;
    if (!(await this.confirmarDescarte()) || lugar !== this.lugar) return;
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
      if (lugar === this.lugar) {
        this.eligioSi.set(false);
        this.cargar(id, config.clave);
      }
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
    const lugar = this.lugar;
    this.guardando.set(true);
    this.erroresServidor.set([]);
    this.api.baja(id, config.clave, registro.id, motivo).subscribe({
      next: () => {
        this.toast.success('Registro dado de baja.');
        this.estado.recargarSecciones();
        if (lugar !== this.lugar) return;
        this.guardando.set(false);
        this.bajaPendiente.set(null);
        this.eligioSi.set(false);
        this.cargar(id, config.clave);
      },
      error: (err: HttpErrorResponse) =>
        this.alFallar(err, 'No se pudo dar de baja el registro.', lugar),
    });
  }

  /** «Siguiente» apagado en una lista sin respuesta o sin registros: explica en vez de avanzar. */
  protected avisarListaPendiente(): void {
    this.toast.info(this.textoListaPendiente());
  }

  protected cerrarBaja(): void {
    if (!this.guardando()) this.bajaPendiente.set(null);
  }

  /**
   * Botón «Agregar» de las leyendas: con registros abre un registro nuevo; sin ellos abre el
   * formulario (y quita la marca «Ninguno» si la había).
   */
  protected pulsarAgregar(): void {
    if (this.registrosVigentes().length > 0) void this.agregar();
    else void this.elegirNinguno(false);
  }

  /** «Agregar» (false) o «Ninguno» (true, guarda la marca): repetir la opción activa no hace nada. */
  protected async elegirNinguno(ninguno: boolean): Promise<void> {
    if (this.soloLectura() || this.procesandoNinguno() || this.guardando()) return;
    if (!ninguno) {
      // «Sí» sin respuesta solo abre el formulario (no se guarda nada); desde «No» quita la marca.
      if (this.datos()?.ninguno) this.quitarNinguno();
      else this.eligioSi.set(true);
      return;
    }
    if (this.datos()?.ninguno) return;
    // Con registros guardados «No» no aplica: solo se explica, sin tocar nada.
    if (this.registrosVigentes().length > 0) {
      this.toast.info('Ya tienes registros guardados. Para elegir «No», primero dalos de baja.');
      return;
    }
    // Marcar «Ninguno» recarga y vacía el formulario: antes se pregunta por lo capturado.
    const lugar = this.lugar;
    if (!(await this.confirmarDescarte()) || lugar !== this.lugar) return;
    this.marcarNinguno();
  }

  private quitarNinguno(): void {
    const id = this.estado.declaracionId();
    const config = this.config();
    if (id === null || !config) return;
    const lugar = this.lugar;
    this.procesandoNinguno.set(true);
    this.api.quitarNinguno(id, config.clave).subscribe({
      next: () => {
        this.estado.recargarSecciones();
        if (lugar !== this.lugar) return;
        this.procesandoNinguno.set(false);
        this.eligioSi.set(true);
        this.cargar(id, config.clave);
      },
      error: (error: unknown) => {
        if (lugar === this.lugar) this.procesandoNinguno.set(false);
        this.toast.errorHttp(error, 'No se pudo quitar la marca «Ninguno».');
      },
    });
  }

  /** «Ninguno» se marca directo, sin confirmar: se deshace eligiendo «Sí». */
  private marcarNinguno(): void {
    const id = this.estado.declaracionId();
    const config = this.config();
    if (id === null || !config) return;
    const lugar = this.lugar;
    this.procesandoNinguno.set(true);
    this.api.marcarNinguno(id, config.clave).subscribe({
      next: () => {
        this.estado.recargarSecciones();
        if (lugar !== this.lugar) return;
        this.procesandoNinguno.set(false);
        this.cargar(id, config.clave);
      },
      error: (error: unknown) => {
        if (lugar === this.lugar) this.procesandoNinguno.set(false);
        this.toast.errorHttp(error, 'No se pudo marcar la sección como ninguno.');
      },
    });
  }

  protected readonly tituloFicha = (r: RegistroSeccion) =>
    tituloFicha(this.config()?.columnas, (c) => this.celda(r, c));
  protected readonly subtituloFicha = (r: RegistroSeccion) =>
    subtituloFicha(this.config()?.columnas, (c) => this.celda(r, c));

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

/** Textos genéricos para listas sin leyendas propias. */
const LEYENDAS_GENERICAS = {
  agregar: 'Seleccione si desea registrar información en este apartado.',
  ninguno: 'Seleccione si no tiene información que declarar en este apartado.',
  conRegistros:
    'Seleccione si desea agregar otro registro; de lo contrario, vaya al siguiente apartado.',
};

const SIN_INFORMACION = 'No se registró información en este apartado.';

/** Un renglón de la lista: su acción, su texto y si es la opción ya elegida. */
export interface LineaLeyenda {
  accion: 'agregar' | 'ninguno';
  texto: string;
  elegido?: boolean;
}

/**
 * Lleva `el` al inicio de su contenedor con scroll, sin mover la página completa: `scrollIntoView`
 * también desplaza la ventana y escondía la barra superior.
 */
export function desplazarHasta(el: HTMLElement): void {
  let p = el.parentElement;
  while (
    p &&
    !(p.scrollHeight > p.clientHeight && /auto|scroll/.test(getComputedStyle(p).overflowY))
  )
    p = p.parentElement;
  if (!p) return;
  const top = el.getBoundingClientRect().top - p.getBoundingClientRect().top + p.scrollTop - 16;
  p.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
}
