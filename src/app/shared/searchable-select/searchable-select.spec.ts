import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OpcionSelect, SearchableSelect } from './searchable-select';

const POCAS: OpcionSelect[] = [
  { id: 1, nombre: 'Uno' },
  { id: 2, nombre: 'Dos' },
];
const MUCHAS: OpcionSelect[] = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  nombre: i === 0 ? 'Ángel' : `Opción ${i + 1}`,
}));

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, SearchableSelect],
  template: `<app-searchable-select [formControl]="control" [opciones]="opciones()" inputId="x" />`,
})
class Anfitrion {
  control = new FormControl<number | string | null>(null);
  opciones = signal<OpcionSelect[]>(POCAS);
}

describe('SearchableSelect', () => {
  let fixture: ComponentFixture<Anfitrion>;
  const campo = () => fixture.nativeElement.querySelector('input') as HTMLInputElement;
  const opciones = () =>
    Array.from(fixture.nativeElement.querySelectorAll('[role=option]')) as HTMLElement[];
  const tecla = (key: string) => {
    campo().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(Anfitrion);
    fixture.detectChanges();
  });

  it('con pocas opciones es de solo lectura y selecciona con mousedown', () => {
    expect(campo().readOnly).toBe(true);
    expect(campo().id).toBe('x');
    campo().click();
    fixture.detectChanges();
    expect(opciones().length).toBe(2);
    opciones()[1].dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.control.value).toBe(2);
    expect(campo().value).toBe('Dos');
    expect(opciones().length).toBe(0);
  });

  it('refleja el valor escrito por el control y vacía si ya no existe', () => {
    fixture.componentInstance.control.setValue(1);
    fixture.detectChanges();
    expect(campo().value).toBe('Uno');
    fixture.componentInstance.opciones.set([{ id: 5, nombre: 'Cinco' }]);
    fixture.detectChanges();
    expect(campo().value).toBe('');
  });

  it('busca sin distinguir mayúsculas ni acentos y navega con teclado', () => {
    fixture.componentInstance.opciones.set(MUCHAS);
    fixture.detectChanges();
    expect(campo().readOnly).toBe(false);
    campo().focus();
    campo().value = 'angel';
    campo().dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(opciones().length).toBe(1);
    tecla('Enter');
    expect(fixture.componentInstance.control.value).toBe(1);
    campo().value = 'zzz';
    campo().dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Sin resultados');
    tecla('Escape');
    expect(opciones().length).toBe(0);
  });

  it('flechas mueven la opción activa y marca tocado al cerrar', () => {
    campo().click();
    fixture.detectChanges();
    tecla('ArrowDown');
    expect(campo().getAttribute('aria-activedescendant')).toContain('-op-1');
    tecla('Tab');
    expect(fixture.componentInstance.control.touched).toBe(true);
  });

  it('respeta el estado deshabilitado del control', () => {
    fixture.componentInstance.control.disable();
    fixture.detectChanges();
    expect(campo().disabled).toBe(true);
  });
});
