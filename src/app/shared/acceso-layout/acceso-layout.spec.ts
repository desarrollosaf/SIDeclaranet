import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AccesoLayout } from './acceso-layout';

@Component({
  standalone: true,
  imports: [AccesoLayout],
  template: `<app-acceso-layout
    activa="registro"
    [pideAviso]="pideAviso()"
    (aceptaAviso)="aceptado = aceptado + 1"
  >
    <input class="escrito" />
  </app-acceso-layout>`,
})
class Anfitrion {
  readonly pideAviso = signal(false);
  aceptado = 0;
}

describe('AccesoLayout', () => {
  let fixture: ComponentFixture<Anfitrion>;
  let el: HTMLElement;

  const estable = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const ir = async (url: string) => {
    await TestBed.inject(Router).navigateByUrl(url);
    await estable();
  };
  const activa = () => el.querySelector('nav [aria-current="page"]')?.textContent?.trim();
  const clic = async (selector: string) => {
    el.querySelector<HTMLElement>(selector)!.click();
    await new Promise((r) => setTimeout(r));
    await estable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    fixture = TestBed.createComponent(Anfitrion);
    el = fixture.nativeElement;
    await estable();
  });

  it('marca la pantalla activa con aria-current', () => {
    expect(activa()).toBe('Registro de usuarios');
    expect(el.querySelectorAll('nav a')).toHaveLength(5);
    expect(el.querySelector('.lema')).not.toBeNull();
  });

  it('abre la guía y el aviso por `ver` sin destruir lo escrito, y los cierra', async () => {
    const campo = el.querySelector<HTMLInputElement>('.escrito')!;
    campo.value = 'ana';

    await clic('nav [data-opcion="guia"]');
    expect(TestBed.inject(Router).url).toContain('ver=guia');
    expect(el.querySelector('app-guia-usuario')).not.toBeNull();
    expect(activa()).toBe('Guía de usuario');
    expect(el.querySelector('.lema')).toBeNull();
    expect(el.querySelector('.isla__contenido')!.hasAttribute('hidden')).toBe(true);
    expect(el.querySelector('.escrito')).toBe(campo);

    await ir('/?ver=aviso');
    expect(el.querySelector('app-aviso-privacidad')?.textContent).toContain('Declara Legis net');
    expect(activa()).toBe('Aviso de privacidad');
    expect(el.querySelector('.aceptar')).toBeNull();

    expect(el.querySelector('app-hoja-aviso .cerrar')).toBeNull();
    await ir('/');
    expect(el.querySelector('app-hoja-aviso')).toBeNull();
    expect(el.querySelector('.isla__contenido')!.hasAttribute('hidden')).toBe(false);
    expect(el.querySelector<HTMLInputElement>('.escrito')!.value).toBe('ana');
  });

  it('ignora un `ver` desconocido', async () => {
    await ir('/?ver=otra');
    expect(el.querySelector('.isla__contenido')!.hasAttribute('hidden')).toBe(false);
    expect(activa()).toBe('Registro de usuarios');
  });

  it('solo si la pantalla lo pide ofrece aceptar el aviso; al aceptar emite y cierra', async () => {
    fixture.componentInstance.pideAviso.set(true);
    await ir('/?ver=aviso');
    await clic('.aceptar');
    expect(fixture.componentInstance.aceptado).toBe(1);
    expect(TestBed.inject(Router).url).toBe('/');
    expect(el.querySelector('app-hoja-aviso')).toBeNull();
  });
});
