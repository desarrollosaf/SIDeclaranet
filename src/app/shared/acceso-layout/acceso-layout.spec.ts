import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AccesoLayout } from './acceso-layout';

describe('AccesoLayout', () => {
  const crear = () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(AccesoLayout);
    fixture.componentRef.setInput('activa', 'acceso');
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  };

  it('enlaza la guía de usuario en otra pestaña y ya no hay opciones pendientes', () => {
    const { el } = crear();
    const guia = el.querySelector<HTMLAnchorElement>('a[href="assets/guia-usuario.pdf"]')!;
    expect(guia.textContent).toContain('Guía de usuario');
    expect(guia.target).toBe('_blank');
    expect(guia.rel).toBe('noopener');
    expect(el.textContent).not.toContain('Próximamente');
    expect(el.querySelector('[aria-disabled]')).toBeNull();
  });

  it('abre el aviso de privacidad solo con «Cerrar»', async () => {
    const { fixture, el } = crear();
    expect(el.querySelector('app-modal')).toBeNull();
    el.querySelector<HTMLButtonElement>('nav button')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(el.querySelector('app-aviso-privacidad')?.textContent).toContain('Declara Legis net');
    const botones = el.querySelectorAll<HTMLButtonElement>('[modal-pie] button');
    expect(botones).toHaveLength(1);
    expect(botones[0].textContent?.trim()).toBe('Cerrar');

    botones[0].click();
    fixture.detectChanges();
    expect(el.querySelector('[modal-pie]')).toBeNull();
  });
});
