import { ChangeDetectorRef, Directive, ElementRef, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';

export type ModoSoloNumeros = 'enteros' | 'monto' | 'pesos' | 'entero';

/**
 * Deja solo lo permitido: `enteros` = dígitos (teléfonos, códigos postales); `monto` y `pesos` =
 * dígitos, punto decimal y comas; `entero` (una cantidad sin centavos) = dígitos y punto decimal.
 */
export function limpiarNumeros(texto: string, modo: ModoSoloNumeros): string {
  if (modo === 'enteros') return texto.replace(/\D/g, '');
  if (modo === 'pesos') return sinSeparadoresDeMiles(texto);
  if (modo === 'entero') return sinSeparadoresDeMiles(texto).replace(/,/g, '');
  const limpio = texto.replace(/[^\d.,]/g, '');
  const primero = limpio.indexOf('.');
  return primero < 0
    ? limpio
    : limpio.slice(0, primero + 1) + limpio.slice(primero + 1).replace(/\./g, '');
}

/**
 * Para cantidades sin centavos: deja dígitos, puntos y comas, y quita los puntos usados como
 * separadores de miles (`1.234.567`). El punto sigue siendo el decimal cuando es uno solo; así
 * un segundo punto tecleado por error no multiplica la cantidad.
 */
function sinSeparadoresDeMiles(texto: string): string {
  const limpio = texto.replace(/[^\d.,]/g, '');
  if (/^\d{1,3}(\.\d{3}){2,}$/.test(limpio)) return limpio.replace(/\./g, '');
  // Formato con coma decimal (`1.500.000,00`): los centavos van después de la coma.
  if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(limpio)) return limpio.split(',')[0].replace(/\./g, '');
  return limpio;
}

/** Lo más que cabe en las columnas INTEGER donde se guardan los montos en pesos. */
export const MAX_PESOS = 2_147_483_647;

/** Dígitos enteros que admite un monto (el servidor acepta hasta 999,999,999,999.99). */
export const MAX_ENTEROS_MONTO = 12;

/**
 * Monto mientras se escribe: solo dígitos y un punto, sin ceros a la izquierda, máximo 2
 * decimales y comas de miles (`1234567.5` → `1,234,567.5`).
 */
export function formatearMontoEnVivo(texto: string): string {
  const limpio = texto.replace(/[^\d.]/g, '');
  const punto = limpio.indexOf('.');
  let entero = punto < 0 ? limpio : limpio.slice(0, punto);
  const decimales =
    punto < 0
      ? null
      : limpio
          .slice(punto + 1)
          .replace(/\./g, '')
          .slice(0, 2);
  entero = entero.replace(/^0+(?=\d)/, '').slice(0, MAX_ENTEROS_MONTO);
  if (entero === '' && decimales !== null) entero = '0';
  const conComas = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decimales === null ? conComas : `${conComas}.${decimales}`;
}

/** Pesos enteros con comas de miles (`15000` → `15,000`); los centavos se descartan. */
export function formatearPesos(valor: unknown): string {
  if (valor === null || valor === undefined) return '';
  const texto =
    typeof valor === 'number'
      ? Number.isFinite(valor)
        ? String(Math.round(valor))
        : ''
      : String(valor);
  return formatearMontoEnVivo(texto.split('.')[0]);
}

/** Monto completo con comas y 2 decimales (`25000` → `25,000.00`); vacío → ''. */
export function formatearMonto(valor: unknown): string {
  if (valor === null || valor === undefined) return '';
  const texto =
    typeof valor === 'number' ? (Number.isFinite(valor) ? valor.toFixed(2) : '') : String(valor);
  const vivo = formatearMontoEnVivo(texto);
  if (vivo === '') return '';
  const [entero, decimales = ''] = vivo.split('.');
  return `${entero}.${(decimales + '00').slice(0, 2)}`;
}

/** True si el patrón solo admite dígitos (p. ej. `^[0-9]{5}$`, `^\d{1,6}$`). */
export function patronSoloDigitos(patron: RegExp | string | undefined): boolean {
  if (!patron) return false;
  const fuente = (typeof patron === 'string' ? patron : patron.source).trim();
  const cuerpo = fuente.replace(/^\^/, '').replace(/\$$/, '');
  return /^(\[0-9\]|\\d)(\{\d+(,\d*)?\}|\+|\*)?$/.test(cuerpo);
}

/**
 * Impide capturar caracteres no numéricos (también al pegar). Actualiza el control sin
 * emitir eventos dobles y conserva la posición del cursor.
 *
 * En `pesos` y `entero` el campo deja ver un punto y 2 decimales mientras se escribe (si se
 * borrara el punto, los centavos quedarían como pesos), pero el control recibe solo la parte
 * entera; al salir del campo la vista también queda sin decimales. En `pesos` no deja escribir
 * ni pegar una cantidad mayor a MAX_PESOS.
 */
@Directive({
  selector: 'input[appSoloNumeros]',
  standalone: true,
  host: {
    '(input)': 'alEscribir($event)',
    '(beforeinput)': 'antesDeEscribir($event)',
    '(blur)': 'alSalir()',
  },
})
export class SoloNumeros {
  /**
   * Sin valor o 'enteros': solo dígitos; 'monto': comas de miles al escribir y 2 decimales al
   * salir del campo; 'pesos': pesos sin centavos con comas de miles; 'entero': cantidad sin
   * decimales y sin comas; 'ninguno' desactiva el filtro.
   */
  readonly modo = input<ModoSoloNumeros | 'ninguno' | ''>('enteros', { alias: 'appSoloNumeros' });

  private readonly control = inject(NgControl, { optional: true, self: true });
  private readonly elemento = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly vista = inject(ChangeDetectorRef);

  /** Se escribió algo desde la última salida del campo (no se tocan los valores cargados). */
  private escrito = false;

  constructor() {
    // En fase de captura: corre siempre antes que los oyentes `input` del mismo campo (entre
    // ellos el de Angular Forms, que copiaría al control los decimales que están a la vista).
    this.elemento.nativeElement.addEventListener(
      'input',
      (evento) => this.alEscribirSinDecimales(evento),
      { capture: true },
    );
  }

  /**
   * Filtra lo tecleado o pegado antes de que el navegador aplique maxlength; si no, pegar
   * «722-123-4567» en un campo de 10 se recortaría a «722-123-45» y se perderían dígitos.
   */
  protected antesDeEscribir(evento: InputEvent): void {
    const modo = this.modo();
    if (modo === 'ninguno') return;
    const texto = evento.data ?? evento.dataTransfer?.getData('text/plain') ?? null;
    if (texto === null) return;
    const limpio = limpiarNumeros(texto, modo || 'enteros');
    const campo = this.elemento.nativeElement;
    const inicio = campo.selectionStart ?? campo.value.length;
    const fin = campo.selectionEnd ?? inicio;
    // Se ignora completo: recortarlo dejaría otra cantidad sin que se note.
    if (
      modo === 'pesos' &&
      limpio &&
      pesosDe(campo.value.slice(0, inicio) + limpio + campo.value.slice(fin)) > MAX_PESOS
    ) {
      evento.preventDefault();
      return;
    }
    if (limpio === texto) return;
    evento.preventDefault();
    if (!limpio) return;
    const max = campo.maxLength > 0 ? campo.maxLength : Infinity;
    const cabe = Math.max(0, max - (campo.value.length - (fin - inicio)));
    campo.setRangeText(limpio.slice(0, cabe), inicio, fin, 'end');
    campo.dispatchEvent(new Event('input', { bubbles: true }));
  }

  protected alEscribir(evento: Event): void {
    const modo = this.modo();
    // 'pesos' y 'entero' se atienden en `alEscribirSinDecimales`.
    if (modo === 'ninguno' || modo === 'pesos' || modo === 'entero') return;
    const campo = this.elemento.nativeElement;
    const original = campo.value;
    const cursor = campo.selectionStart ?? original.length;
    let limpio: string;
    let nuevoCursor: number;
    if (modo === 'monto') {
      limpio = formatearMontoEnVivo(original);
      if (limpio === original) return;
      // El cursor queda detrás del mismo número de dígitos/punto que tenía antes.
      const antes = original.slice(0, cursor).replace(/[^\d.]/g, '').length;
      nuevoCursor = posicionTrasCaracteres(limpio, antes);
    } else {
      limpio = limpiarNumeros(original, modo || 'enteros');
      if (limpio === original) return;
      nuevoCursor = limpiarNumeros(original.slice(0, cursor), modo || 'enteros').length;
    }
    this.mostrar(limpio, nuevoCursor);
    this.control?.control?.setValue(limpio, { emitEvent: false });
    // Sin control reactivo: que otros oyentes (ngModel, etc.) vean el valor limpio.
    if (!this.control) evento.stopPropagation();
  }

  /** `pesos` y `entero`: la vista admite decimales y el control recibe solo la parte entera. */
  private alEscribirSinDecimales(evento: Event): void {
    const modo = this.modo();
    if (modo !== 'pesos' && modo !== 'entero') return;
    this.escrito = true;
    const campo = this.elemento.nativeElement;
    const original = campo.value;
    const cursor = campo.selectionStart ?? original.length;
    const texto = sinSeparadoresDeMiles(original);
    let limpio = formatearMontoEnVivo(texto);
    if (modo === 'entero') limpio = limpio.replace(/,/g, '');
    if (limpio !== original) {
      // Si se quitaron puntos de miles, para ubicar el cursor solo cuentan los dígitos.
      const sinPuntos = original.includes('.') && !texto.includes('.');
      let antes = original.slice(0, cursor).replace(sinPuntos ? /\D/g : /[^\d.]/g, '').length;
      // `.5` se muestra como `0.5`: el cero agregado también queda antes del cursor.
      if (antes > 0 && texto.startsWith('.')) antes++;
      this.mostrar(limpio, posicionTrasCaracteres(limpio, antes));
    }
    const control = this.control?.control;
    if (!control) return;
    // El control ya queda actualizado aquí: los demás oyentes no deben pisarlo.
    evento.stopImmediatePropagation();
    this.emitir(limpio.split('.')[0]);
  }

  /** Pone en el control lo capturado, como Angular Forms, sin reescribir el campo. */
  private emitir(valor: string): void {
    const control = this.control!.control!;
    control.markAsDirty();
    if (control.value !== valor) {
      control.setValue(valor, { emitModelToViewChange: false });
      this.control!.viewToModelUpdate(valor);
    }
    this.vista.markForCheck();
  }

  private mostrar(texto: string, cursor: number): void {
    const campo = this.elemento.nativeElement;
    campo.value = texto;
    try {
      campo.setSelectionRange(cursor, cursor);
    } catch {
      /* algunos tipos de input no admiten selección */
    }
  }

  /**
   * Al salir de un monto se completan los centavos (`25,000` → `25,000.00`); en `pesos` y
   * `entero` se quitan los decimales que se hayan escrito (`15,000.50` → `15,000`).
   */
  protected alSalir(): void {
    const modo = this.modo();
    if (modo === 'pesos' || modo === 'entero') {
      this.quitarDecimales();
      return;
    }
    if (modo !== 'monto') return;
    const campo = this.elemento.nativeElement;
    const completo = formatearMonto(campo.value);
    if (completo === campo.value) return;
    campo.value = completo;
    if (this.control?.control) this.control.control.setValue(completo);
    else campo.dispatchEvent(new Event('input', { bubbles: true }));
  }

  private quitarDecimales(): void {
    if (!this.escrito) return;
    this.escrito = false;
    const campo = this.elemento.nativeElement;
    const entero = campo.value.split('.')[0];
    if (entero === campo.value) return;
    campo.value = entero;
    if (this.control?.control) this.emitir(entero);
    else campo.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/** Parte entera, como número, de una cantidad en pesos a medio escribir. */
function pesosDe(texto: string): number {
  return Number(sinSeparadoresDeMiles(texto).split('.')[0].replace(/,/g, ''));
}

/** Posición en `texto` justo después de `n` dígitos/puntos (las comas no cuentan). */
function posicionTrasCaracteres(texto: string, n: number): number {
  if (n <= 0) return 0;
  let vistos = 0;
  for (let i = 0; i < texto.length; i++) {
    if (texto[i] !== ',' && ++vistos === n) return i + 1;
  }
  return texto.length;
}
