import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  SoloNumeros,
  formatearMonto,
  formatearMontoEnVivo,
  limpiarNumeros,
  patronSoloDigitos,
} from './solo-numeros';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, SoloNumeros],
  template: `
    <input id="a" [formControl]="enteros" appSoloNumeros="enteros" />
    <input id="b" [formControl]="monto" appSoloNumeros="monto" />
    <input id="c" [formControl]="pesos" appSoloNumeros="pesos" />
    <input id="d" [formControl]="entero" appSoloNumeros="entero" maxlength="9" />
  `,
})
class Anfitrion {
  enteros = new FormControl('');
  monto = new FormControl('');
  pesos = new FormControl('');
  entero = new FormControl('');
}

describe('SoloNumeros', () => {
  function escribir(id: string, valor: string) {
    const fixture = TestBed.createComponent(Anfitrion);
    fixture.detectChanges();
    const campo = fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    return { campo, componente: fixture.componentInstance };
  }

  it('quita letras y símbolos en enteros', () => {
    const { campo, componente } = escribir('a', '55a-12 3x');
    expect(campo.value).toBe('55123');
    expect(componente.enteros.value).toBe('55123');
  });

  it('en monto deja un solo punto, 2 decimales y pone las comas de miles', () => {
    const { campo, componente } = escribir('b', '1,2a34567.4.56');
    expect(campo.value).toBe('1,234,567.45');
    expect(componente.monto.value).toBe('1,234,567.45');
  });

  it('en monto completa los centavos al salir del campo', () => {
    const { campo, componente } = escribir('b', '25000');
    expect(campo.value).toBe('25,000');
    campo.dispatchEvent(new Event('blur'));
    expect(campo.value).toBe('25,000.00');
    expect(componente.monto.value).toBe('25,000.00');
  });

  it('formatearMontoEnVivo y formatearMonto', () => {
    expect(formatearMontoEnVivo('0001234')).toBe('1,234');
    expect(formatearMontoEnVivo('.5')).toBe('0.5');
    expect(formatearMontoEnVivo('0')).toBe('0');
    expect(formatearMontoEnVivo('1234567890123456')).toBe('123,456,789,012');
    expect(formatearMonto(25000)).toBe('25,000.00');
    expect(formatearMonto('1234.5')).toBe('1,234.50');
    expect(formatearMonto(0)).toBe('0.00');
    expect(formatearMonto('')).toBe('');
    expect(formatearMonto(null)).toBe('');
  });

  it('limpiarNumeros', () => {
    expect(limpiarNumeros('-1.5', 'enteros')).toBe('15');
    expect(limpiarNumeros('-1.5', 'monto')).toBe('1.5');
    expect(limpiarNumeros('$1,500.50', 'pesos')).toBe('1,500.50');
    expect(limpiarNumeros('$1,500.50', 'entero')).toBe('1500.50');
    expect(limpiarNumeros('1.234.567', 'entero')).toBe('1234567');
  });

  function montar(id: 'a' | 'c' | 'd') {
    const fixture = TestBed.createComponent(Anfitrion);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    const campo = fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
    const control = { a: componente.enteros, c: componente.pesos, d: componente.entero }[id];
    return { campo, control };
  }

  /** Teclea carácter por carácter donde esté el cursor, como lo haría el navegador. */
  function teclear(campo: HTMLInputElement, texto: string) {
    for (const letra of texto) {
      const antes = new InputEvent('beforeinput', { data: letra, cancelable: true });
      if (!campo.dispatchEvent(antes)) continue;
      const inicio = campo.selectionStart ?? campo.value.length;
      campo.setRangeText(letra, inicio, campo.selectionEnd ?? inicio, 'end');
      campo.dispatchEvent(new InputEvent('input', { data: letra, inputType: 'insertText' }));
    }
  }

  /** Pega el texto en un campo vacío; si la directiva no interviene, lo inserta el navegador. */
  function pegar(campo: HTMLInputElement, texto: string) {
    const antes = new InputEvent('beforeinput', { data: texto, cancelable: true });
    if (!campo.dispatchEvent(antes)) return;
    campo.setRangeText(texto, 0, campo.value.length, 'end');
    campo.dispatchEvent(new Event('input'));
  }

  const salir = (campo: HTMLInputElement) => campo.dispatchEvent(new Event('blur'));

  it('en pesos, pegar con centavos no los convierte en pesos', () => {
    const { campo, control } = montar('c');
    pegar(campo, '$ 25,000.00');
    expect(campo.value).toBe('25,000.00');
    expect(control.value).toBe('25,000');
    expect(control.dirty).toBe(true);
    salir(campo);
    expect(campo.value).toBe('25,000');
    expect(control.value).toBe('25,000');
  });

  it('en pesos, teclear centavos los deja ver pero el control recibe solo los pesos', () => {
    const { campo, control } = montar('c');
    const emitidos: unknown[] = [];
    control.valueChanges.subscribe((v) => emitidos.push(v));
    teclear(campo, '15000.50');
    expect(campo.value).toBe('15,000.50');
    expect(control.value).toBe('15,000');
    expect(emitidos.at(-1)).toBe('15,000');
    expect(emitidos.some((v) => String(v).includes('.'))).toBe(false);
    salir(campo);
    expect(campo.value).toBe('15,000');
    expect(control.value).toBe('15,000');
  });

  it('en pesos, un segundo punto o un tercer decimal no cambian la cantidad', () => {
    const { campo, control } = montar('c');
    teclear(campo, '15000.5.07');
    expect(campo.value).toBe('15,000.50');
    expect(control.value).toBe('15,000');
  });

  it('en pesos, los puntos de miles se quitan al pegar', () => {
    for (const texto of ['1.234.567', '1.234.567,89']) {
      const { campo, control } = montar('c');
      pegar(campo, texto);
      expect(campo.value).toBe('1,234,567');
      expect(control.value).toBe('1,234,567');
    }
  });

  it('en pesos no deja escribir más de lo que cabe en la base', () => {
    const { campo, control } = montar('c');
    teclear(campo, '2147483647');
    expect(control.value).toBe('2,147,483,647');
    teclear(campo, '1');
    expect(campo.value).toBe('2,147,483,647');
    expect(control.value).toBe('2,147,483,647');
    teclear(campo, '.50');
    expect(campo.value).toBe('2,147,483,647.50');
    expect(control.value).toBe('2,147,483,647');
  });

  it('en pesos, pegar una cantidad que no cabe no cambia el campo', () => {
    for (const texto of ['3000000000', '$ 3,000,000,000.00', '3.000.000.000']) {
      const { campo, control } = montar('c');
      teclear(campo, '5');
      pegar(campo, texto);
      expect(campo.value).toBe('5');
      expect(control.value).toBe('5');
    }
  });

  it('en entero no pone comas, quita las pegadas y descarta los decimales', () => {
    const { campo, control } = montar('d');
    pegar(campo, '25,000.00');
    expect(control.value).toBe('25000');
    salir(campo);
    expect(campo.value).toBe('25000');
    expect(control.value).toBe('25000');
  });

  it('en entero, un porcentaje con decimales se queda en la parte entera', () => {
    const { campo, control } = montar('d');
    teclear(campo, '33.5');
    expect(campo.value).toBe('33.5');
    expect(control.value).toBe('33');
    salir(campo);
    expect(campo.value).toBe('33');
    expect(control.value).toBe('33');
  });

  it('en entero respeta maxlength al pegar, sin contar las comas', () => {
    const { campo, control } = montar('d');
    pegar(campo, '$150,000,000.00');
    expect(campo.value).toBe('150000000');
    expect(control.value).toBe('150000000');
  });

  it('en entero, salir sin escribir no modifica un valor cargado', () => {
    const { campo, control } = montar('d');
    control.setValue('120.50');
    salir(campo);
    expect(campo.value).toBe('120.50');
    expect(control.value).toBe('120.50');
  });

  it('en enteros un teléfono con puntos conserva todos sus dígitos', () => {
    const { campo, control } = montar('a');
    pegar(campo, '722.123.4567');
    expect(campo.value).toBe('7221234567');
    expect(control.value).toBe('7221234567');
  });

  it('patronSoloDigitos detecta patrones numéricos', () => {
    expect(patronSoloDigitos('^[0-9]{5}$')).toBe(true);
    expect(patronSoloDigitos('^\\d{5}$')).toBe(true);
    expect(patronSoloDigitos('^\\d{1,6}$')).toBe(true);
    expect(patronSoloDigitos(/^[0-9]{1,9}$/)).toBe(true);
    expect(patronSoloDigitos('^[A-Za-z0-9-]{1,8}$')).toBe(false);
    expect(patronSoloDigitos('^[0-9A-Za-zÀ-ÖØ-öø-ÿ ,.-]{1,16}$')).toBe(false);
    expect(patronSoloDigitos(undefined)).toBe(false);
  });
});
