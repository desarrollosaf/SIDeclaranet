import { Directive, ElementRef, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';

export type ModoSoloNumeros = 'enteros' | 'monto';

/** Deja solo lo permitido: `enteros` = dígitos; `monto` = dígitos, un punto decimal y comas. */
export function limpiarNumeros(texto: string, modo: ModoSoloNumeros): string {
  if (modo === 'enteros') return texto.replace(/\D/g, '');
  const limpio = texto.replace(/[^\d.,]/g, '');
  const primero = limpio.indexOf('.');
  return primero < 0
    ? limpio
    : limpio.slice(0, primero + 1) + limpio.slice(primero + 1).replace(/\./g, '');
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
 */
@Directive({
  selector: 'input[appSoloNumeros]',
  standalone: true,
  host: { '(input)': 'alEscribir($event)', '(beforeinput)': 'antesDeEscribir($event)' },
})
export class SoloNumeros {
  /** Sin valor o 'enteros': solo dígitos; 'ninguno' desactiva el filtro. */
  readonly modo = input<ModoSoloNumeros | 'ninguno' | ''>('enteros', { alias: 'appSoloNumeros' });

  private readonly control = inject(NgControl, { optional: true, self: true });
  private readonly elemento = inject<ElementRef<HTMLInputElement>>(ElementRef);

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
    if (limpio === texto) return;
    evento.preventDefault();
    if (!limpio) return;
    const campo = this.elemento.nativeElement;
    const inicio = campo.selectionStart ?? campo.value.length;
    const fin = campo.selectionEnd ?? inicio;
    const max = campo.maxLength > 0 ? campo.maxLength : Infinity;
    const cabe = Math.max(0, max - (campo.value.length - (fin - inicio)));
    campo.setRangeText(limpio.slice(0, cabe), inicio, fin, 'end');
    campo.dispatchEvent(new Event('input', { bubbles: true }));
  }

  protected alEscribir(evento: Event): void {
    const modo = this.modo();
    if (modo === 'ninguno') return;
    const campo = this.elemento.nativeElement;
    const original = campo.value;
    const limpio = limpiarNumeros(original, modo || 'enteros');
    if (limpio === original) return;
    const cursor = campo.selectionStart ?? original.length;
    const nuevoCursor = limpiarNumeros(original.slice(0, cursor), modo || 'enteros').length;
    campo.value = limpio;
    try {
      campo.setSelectionRange(nuevoCursor, nuevoCursor);
    } catch {
      /* algunos tipos de input no admiten selección */
    }
    this.control?.control?.setValue(limpio, { emitEvent: false });
    // Sin control reactivo: que otros oyentes (ngModel, etc.) vean el valor limpio.
    if (!this.control) evento.stopPropagation();
  }
}
