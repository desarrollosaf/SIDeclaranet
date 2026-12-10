import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { SoloNumeros, limpiarNumeros, patronSoloDigitos } from './solo-numeros';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, SoloNumeros],
  template: `
    <input id="a" [formControl]="enteros" appSoloNumeros="enteros" />
    <input id="b" [formControl]="monto" appSoloNumeros="monto" />
  `,
})
class Anfitrion {
  enteros = new FormControl('');
  monto = new FormControl('');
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

  it('en monto deja un solo punto decimal y comas', () => {
    const { campo, componente } = escribir('b', '1,2a3.4.5');
    expect(campo.value).toBe('1,23.45');
    expect(componente.monto.value).toBe('1,23.45');
  });

  it('limpiarNumeros', () => {
    expect(limpiarNumeros('-1.5', 'enteros')).toBe('15');
    expect(limpiarNumeros('-1.5', 'monto')).toBe('1.5');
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
