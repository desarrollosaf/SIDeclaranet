import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  NgControl,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { CalendarioMes, aIso, hoyIso, largo, partes } from '../rango-fechas/calendario-mes';
import {
  avisoFechaImposible,
  enmascararFecha,
  formatearFechaEscrita,
  motivoFechaImposible,
  parsearFechaEscrita,
  revisarEscritura,
} from './parsear-fecha-escrita';

let siguienteId = 0;

/**
 * Selector de UNA fecha: campo de texto «dd-mm-aa» (se puede escribir) y un botón
 * que abre un calendario (el mismo del selector de periodo) con «Limpiar».
 *
 * - Lo escrito se valida y se aplica al salir del campo o con Enter; si no es válido
 *   se conserva la fecha anterior y se avisa bajo el campo. Mientras se
 *   escribe pone los guiones solos (`180826` → `18-08-26`); también acepta `18/08/2026`,
 *   `18.08.2026`, `18082026` y `2026-08-18` (p. ej. al pegar).
 * - No deja teclear un día o mes que no existe y dice el motivo; lo pegado se avisa al salir.
 * - El aviso solo se quita al volver a escribir, elegir un día, «Limpiar» o cuando el
 *   formulario asigna un valor; abrir y cerrar el calendario no lo quita.
 * - Tocar un día fija la fecha al instante y cierra; «Limpiar» la borra y cierra.
 *   Escape o clic fuera cierran sin cambiar nada (el borrador solo marca el día en el calendario).
 * - Año y mes solo navegan; el día siempre lo elige la persona.
 * - Los días fuera de `minimo`..`maximo` (y de `anioMinimo`, o futuros si no
 *   se permiten) quedan deshabilitados.
 * - Se usa con `[(valor)]` (signal) o con formularios reactivos (valor «AAAA-MM-DD» o null).
 */
@Component({
  selector: 'app-fecha',
  standalone: true,
  imports: [CalendarioMes],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './fecha.html',
  styleUrl: './fecha.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => Fecha),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => Fecha),
      multi: true,
    },
  ],
  host: {
    '(document:keydown.escape)': 'cerrarConEscape()',
    '(document:mousedown)': 'alClicGlobal($event)',
  },
})
export class Fecha implements ControlValueAccessor, Validator {
  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly disparador = viewChild<ElementRef<HTMLButtonElement>>('disparador');
  private readonly campo = viewChild<ElementRef<HTMLInputElement>>('campo');
  private readonly popover = viewChild<ElementRef<HTMLElement>>('popover');

  readonly etiqueta = input('Fecha');
  readonly requerido = input(false);
  /** Primera fecha elegible («AAAA-MM-DD»). */
  readonly minimo = input<string | null>(null);
  /** Última fecha elegible («AAAA-MM-DD»). */
  readonly maximo = input<string | null>(null);
  readonly permitirFuturos = input(false);
  readonly anioMinimo = input(1900);
  /** Despliega el calendario dentro del flujo (sin flotar), para contenedores con scroll como los modales. */
  readonly enLinea = input(false);
  /** Id del campo de texto (para pruebas o enlaces externos). */
  readonly idCampo = input<string | null>(null);
  /** Fuerza el estado de error (p. ej. tras intentar guardar). */
  readonly invalido = input(false);
  /** Deshabilita el campo cuando no se usa con formularios reactivos. */
  readonly deshabilitado = input(false);

  /** Fecha aplicada («AAAA-MM-DD») o null. Admite `[(valor)]`. */
  readonly valor = model<string | null>(null);

  protected readonly idEtiqueta = `fecha-etiqueta-${++siguienteId}`;
  protected readonly idError = `fecha-error-${siguienteId}`;

  protected readonly abierto = signal(false);
  private readonly deshabilitadoForm = signal(false);
  protected readonly inactivo = computed(() => this.deshabilitado() || this.deshabilitadoForm());
  protected readonly hoy = signal(hoyIso());
  protected readonly borrador = signal<string | null>(null);
  protected readonly mesInicial = signal(hoyIso());
  protected readonly desplazamiento = signal(0);

  /** Texto del campo: lo escrito por la persona o la fecha aplicada con formato dd/mm/aaaa. */
  protected readonly texto = signal('');
  /** Aviso bajo el campo cuando lo escrito no se pudo aplicar. */
  protected readonly errorTexto = signal('');
  /** Aviso de la última tecla rechazada; mientras siga a la vista se ignoran separadores. */
  private rechazo = '';

  protected readonly textoCampo = computed(() => formatearFechaEscrita(this.valor()));

  protected readonly anioMaximo = computed(() => {
    const anioHoy = partes(this.hoy())[0];
    return this.permitirFuturos() ? anioHoy + 5 : anioHoy;
  });
  protected readonly minimoEfectivo = computed(() => {
    const piso = aIso(this.anioMinimo(), 0, 1);
    const m = this.minimo();
    return m && m > piso ? m : piso;
  });
  protected readonly maximoEfectivo = computed(() => {
    const techo = this.permitirFuturos() ? aIso(this.anioMaximo(), 11, 31) : this.hoy();
    const m = this.maximo();
    return m && m < techo ? m : techo;
  });

  protected readonly estado = computed(() => {
    const b = this.borrador();
    return b ? `Fecha: ${largo(b)}.` : '';
  });

  constructor() {
    // El texto siempre refleja la fecha aplicada (calendario, formulario o `[(valor)]`).
    effect(() => {
      this.texto.set(this.textoCampo());
      untracked(() => this.ponerErrorTexto(''));
    });
  }

  private alCambiar: (valor: string | null) => void = () => undefined;
  private alTocar: () => void = () => undefined;
  private alCambiarValidacion: () => void = () => undefined;

  /** Error visible: lo fuerza quien lo usa o el control está inválido y tocado. */
  protected marcadoInvalido(): boolean {
    if (this.invalido()) return true;
    const control = this.injector.get(NgControl, null, { self: true, optional: true })?.control;
    return !!control && control.invalid && control.touched;
  }

  /** Estado de error del campo: aviso propio, forzado o del formulario. */
  protected conError(): boolean {
    return !!this.errorTexto() || this.marcadoInvalido();
  }

  // --- Validator ---
  /**
   * Con texto escrito que no se pudo aplicar el control queda inválido con `fechaEscrita`
   * (el mensaje ya lo muestra este componente; el formulario no debe pintar «obligatorio»).
   */
  validate(): ValidationErrors | null {
    const mensaje = this.errorTexto();
    return mensaje ? { fechaEscrita: mensaje } : null;
  }
  registerOnValidatorChange(fn: () => void): void {
    this.alCambiarValidacion = fn;
  }

  /** Cambia el aviso bajo el campo y, si cambió, avisa al formulario para que revalide. */
  private ponerErrorTexto(mensaje: string): void {
    if (this.errorTexto() === mensaje) return;
    this.errorTexto.set(mensaje);
    this.alCambiarValidacion();
  }

  // --- ControlValueAccessor ---
  writeValue(valor: string | null): void {
    this.valor.set(valor || null);
    // Aunque el valor sea el mismo, se descarta lo escrito; el formulario revalida después.
    this.texto.set(formatearFechaEscrita(valor));
    this.errorTexto.set('');
  }
  registerOnChange(fn: (valor: string | null) => void): void {
    this.alCambiar = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.alTocar = fn;
  }
  setDisabledState(deshabilitado: boolean): void {
    this.deshabilitadoForm.set(deshabilitado);
    if (deshabilitado) this.abierto.set(false);
  }

  // --- Escritura a mano ---
  protected alEscribir(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const tipo = (evento as InputEvent).inputType ?? '';
    const borrando = tipo.startsWith('delete');
    const nuevo = enmascararFecha(campo.value, { borrando });
    const anterior = this.texto();
    const { aceptar, aviso } = revisarEscritura({
      tipo,
      crudo: campo.value,
      alFinal: campo.selectionStart === campo.value.length,
      anterior,
      nuevo,
      trasRechazo: !!this.rechazo && this.errorTexto() === this.rechazo,
    });
    const enmascarado = aceptar ? nuevo : anterior;
    campo.value = enmascarado;
    campo.setSelectionRange(enmascarado.length, enmascarado.length);
    this.texto.set(enmascarado);
    if (aviso !== null) {
      this.rechazo = aceptar ? '' : aviso;
      this.ponerErrorTexto(aviso);
    }
    // Con el calendario abierto, lo escrito se marca en él al momento.
    if (this.abierto()) {
      const iso = parsearFechaEscrita(enmascarado);
      this.borrador.set(iso);
      if (iso) this.mesInicial.set(iso);
    }
  }

  protected alPulsarEnter(evento: Event): void {
    evento.preventDefault();
    this.confirmarTexto();
  }

  protected alSalirDelCampo(): void {
    this.confirmarTexto();
    this.alTocar();
  }

  /** Aplica lo escrito si es válido; si no, conserva la fecha anterior y avisa. */
  private confirmarTexto(): void {
    const escrito = this.texto().trim();
    if (!escrito) {
      this.ponerErrorTexto('');
      if (this.requerido() || !this.valor()) {
        this.texto.set(this.textoCampo());
      } else {
        this.fijar(null);
      }
      return;
    }
    const iso = parsearFechaEscrita(escrito);
    if (!iso) {
      const motivo = motivoFechaImposible(escrito);
      this.ponerErrorTexto(motivo ? avisoFechaImposible(motivo) : 'Fecha no válida: usa dd-mm-aa');
      return;
    }
    const hoy = hoyIso();
    this.hoy.set(hoy);
    if (iso < this.minimoEfectivo() || iso > this.maximoEfectivo()) {
      const futura = !this.permitirFuturos() && iso > hoy;
      this.ponerErrorTexto(
        futura ? 'No se permiten fechas futuras' : 'La fecha está fuera del rango permitido',
      );
      return;
    }
    this.ponerErrorTexto('');
    this.texto.set(formatearFechaEscrita(iso));
    if (this.abierto()) this.borrador.set(iso);
    if (iso !== this.valor()) this.fijar(iso);
  }

  /** Fija la fecha y avisa al formulario, igual que al elegir en el calendario. */
  private fijar(nuevo: string | null): void {
    // También si es la misma fecha: el texto vuelve a la aplicada.
    this.texto.set(formatearFechaEscrita(nuevo));
    this.ponerErrorTexto('');
    this.valor.set(nuevo);
    this.alCambiar(nuevo);
  }

  // --- Apertura y cierre ---
  /** Clic en el texto: abre el calendario y deja seguir escribiendo. */
  protected abrirDesdeCampo(): void {
    if (!this.abierto()) this.abrir();
  }

  protected alternar(): void {
    if (this.abierto()) this.cerrar(false);
    else this.abrir();
  }

  private abrir(): void {
    if (this.inactivo()) return;
    const hoy = hoyIso();
    this.hoy.set(hoy);
    this.borrador.set(this.valor());
    let mes = this.valor() || hoy;
    if (!this.valor()) {
      if (mes > this.maximoEfectivo()) mes = this.maximoEfectivo();
      if (mes < this.minimoEfectivo()) mes = this.minimoEfectivo();
    }
    this.mesInicial.set(mes);
    this.desplazamiento.set(0);
    this.abierto.set(true);
    afterNextRender(() => this.mantenerEnPantalla(), { injector: this.injector });
  }

  private cerrar(devolverFoco: boolean): void {
    this.abierto.set(false);
    this.alTocar();
    if (devolverFoco) this.disparador()?.nativeElement.focus();
  }

  protected cerrarConEscape(): void {
    if (this.abierto()) this.cerrar(true);
  }

  protected alClicGlobal(evento: MouseEvent): void {
    if (this.abierto() && !this.raiz.nativeElement.contains(evento.target as Node)) {
      this.cerrar(false);
    }
  }

  /** Corre el popover a la izquierda si se saldría de la pantalla (celulares). */
  private mantenerEnPantalla(): void {
    const el = this.popover()?.nativeElement;
    if (!el || this.enLinea()) return;
    const caja = el.getBoundingClientRect();
    const ancho = document.documentElement.clientWidth;
    const exceso = caja.right - (ancho - 8);
    if (exceso > 0) this.desplazamiento.set(-Math.min(exceso, Math.max(caja.left - 8, 0)));
  }

  // --- Elección ---
  /** Fija el día tocado de inmediato y cierra. */
  protected elegirDia(iso: string): void {
    this.borrador.set(iso);
    this.fijar(iso);
    this.cerrar(true);
  }

  /** Borra la fecha de inmediato y cierra; si es requerida, queda inválida al tocarse. */
  protected limpiar(): void {
    this.borrador.set(null);
    this.fijar(null);
    this.cerrar(true);
  }
}
