import { TestBed } from '@angular/core/testing';
import { CalendarioMes } from './calendario-mes';

describe('CalendarioMes: lista de años', () => {
  afterEach(() => vi.restoreAllMocks());

  const crear = () => {
    const fixture = TestBed.createComponent(CalendarioMes);
    const entradas = {
      titulo: 'Fecha',
      minimo: '1900-01-01',
      maximo: '2026-12-31',
      anioMinimo: 1900,
      anioMaximo: 2026,
      mesInicial: '2026-03-15',
    };
    for (const [k, v] of Object.entries(entradas)) fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const abrirAnios = async () => {
      el.querySelector<HTMLElement>('[data-vista="anios"]')!.click();
      fixture.detectChanges();
      await fixture.whenStable();
    };
    return { el, abrirAnios };
  };

  it('tiene la clase de altura máxima y marca el año actual', async () => {
    const { el, abrirAnios } = crear();
    await abrirAnios();
    const lista = el.querySelector('[data-cuerpo="anios"]')!;
    expect(lista.classList.contains('rejilla--anios')).toBe(true);
    expect(lista.querySelector('.sel')?.textContent?.trim()).toBe('2026');
  });

  it('al abrir desplaza solo la lista, no la página', async () => {
    // jsdom no calcula medidas: el año elegido queda 900 px bajo el borde de la lista.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      return { top: this.classList.contains('sel') ? 900 : 0 } as DOMRect;
    });
    const pagina = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const aVista = vi.fn();
    const original = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = aVista;

    const { el, abrirAnios } = crear();
    await abrirAnios();

    expect(el.querySelector<HTMLElement>('[data-cuerpo="anios"]')!.scrollTop).toBe(900);
    expect(pagina).not.toHaveBeenCalled();
    expect(aVista).not.toHaveBeenCalled();
    HTMLElement.prototype.scrollIntoView = original;
  });
});
