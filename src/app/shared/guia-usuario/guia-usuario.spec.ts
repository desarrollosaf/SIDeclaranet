import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CAPTURAS, DUDAS, TEMAS } from './guia-datos';
import { GuiaUsuario } from './guia-usuario';

describe('GuiaUsuario', () => {
  const crear = () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(GuiaUsuario);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const clic = (selector: string) => {
      el.querySelector<HTMLButtonElement>(selector)!.click();
      fixture.detectChanges();
    };
    const paso = () => el.querySelector('.pasos .act b')?.textContent;
    const tema = () => el.querySelector('[role="tab"][aria-selected="true"]')?.textContent?.trim();
    return { fixture, el, clic, paso, tema };
  };

  it('avanza y retrocede paso a paso', () => {
    const { el, clic, paso } = crear();
    expect(paso()).toBe(TEMAS[0].pasos[0].titulo);
    expect(el.querySelector<HTMLButtonElement>('.anterior')!.disabled).toBe(true);
    clic('.siguiente');
    expect(paso()).toBe(TEMAS[0].pasos[1].titulo);
    clic('.anterior');
    expect(paso()).toBe(TEMAS[0].pasos[0].titulo);
  });

  it('cambia de tema al terminar y con las flechas, hasta las dudas', () => {
    const { fixture, el, clic, paso, tema } = crear();
    for (let i = 1; i < TEMAS[0].pasos.length; i++) clic('.siguiente');
    expect(el.querySelector('.siguiente')!.textContent).toContain('Siguiente tema');
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(tema()).toBe(TEMAS[1].nombre);
    expect(paso()).toBe(TEMAS[1].pasos[0].titulo);

    const pestanas = el.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    pestanas[pestanas.length - 1].click();
    fixture.detectChanges();
    expect(el.querySelectorAll('.dudas details')).toHaveLength(DUDAS.length);
    expect(el.querySelector('.izq')!.hasAttribute('hidden')).toBe(true);
  });

  it('ofrece descargar el PDF', () => {
    const { el } = crear();
    const pdf = el.querySelector<HTMLAnchorElement>('a[download]')!;
    expect(pdf.getAttribute('href')).toBe('assets/guia-usuario.pdf');
    expect(pdf.getAttribute('download')).toBe('guia-de-usuario.pdf');
  });

  it('todos los pasos señalan una captura conocida, dentro de ella', () => {
    for (const { captura, zona } of TEMAS.flatMap((t) => t.pasos)) {
      expect(CAPTURAS[captura]).toBeGreaterThan(0);
      expect(zona[0] + zona[2]).toBeLessThanOrEqual(1);
      expect(zona[1] + zona[3]).toBeLessThanOrEqual(1);
    }
  });
});
