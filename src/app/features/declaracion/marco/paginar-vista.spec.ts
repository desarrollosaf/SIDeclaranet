import { paginarVista } from './paginar-vista';

describe('paginarVista', () => {
  const crearDoc = () => {
    const doc = document.implementation.createHTMLDocument('');
    doc.body.innerHTML =
      '<div class="hoja"><div class="hoja-enc"></div>' +
      '<div class="contenido"><style>p{margin:0}</style><p id="a">uno</p><p id="b">dos</p></div></div>';
    return doc;
  };

  afterEach(() => {
    vi.restoreAllMocks();
    delete (Element.prototype as { scrollWidth?: number }).scrollWidth;
  });

  it('si no puede medir deja la hoja continua', () => {
    const doc = crearDoc();
    paginarVista(doc); // Sin defaultView: falla al pedir los estilos.
    expect(doc.querySelector('.hoja #a')).not.toBeNull();
    expect(doc.querySelector('.pagina')).toBeNull();
  });

  it('arma una hoja por columna, con su pie, y oculta lo que no toca', () => {
    const doc = crearDoc();
    Object.defineProperty(doc, 'defaultView', {
      value: { getComputedStyle: () => ({ columnGap: '20px' }) },
    });
    // Tres columnas de 100px separadas 20px: «uno» cae en la primera y «dos» en la tercera.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 100,
      left: 0,
    } as DOMRect);
    Object.defineProperty(Element.prototype, 'scrollWidth', {
      configurable: true,
      get: () => 340,
    });
    vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(function (this: Element) {
      const left = this.id === 'b' ? 240 : 0;
      return [{ left, right: left + 100 }] as unknown as DOMRectList;
    });

    paginarVista(doc);

    const paginas = Array.from(doc.querySelectorAll('.pagina'));
    expect(paginas.map((p) => p.querySelector('.pie')?.textContent)).toEqual([
      'Página 1/3',
      'Página 2/3',
      'Página 3/3',
    ]);
    const visibles = (id: string) =>
      paginas.map((p) => p.querySelector<HTMLElement>(`#${id}`)!.style.visibility !== 'hidden');
    expect(visibles('a')).toEqual([true, false, false]);
    expect(visibles('b')).toEqual([false, false, true]);
    expect(paginas[2].querySelector<HTMLElement>('.flujo')!.style.left).toBe('-240px');
    expect(doc.head.querySelector('style')).not.toBeNull();
    expect(doc.querySelector('.hoja')).toBeNull();
  });
});
