import { Hoja, maquetar, PAGINA } from './motor-pdf-maqueta';

const medir = (t: string, _negrita: boolean, cuerpo: number) =>
  t.length * cuerpo * 0.5;
const ABAJO = PAGINA.alto - (25 * 72) / 25.4;
const documento = (cuerpo: string) =>
  `<html><head></head><body>${cuerpo}</body></html>`;
const armar = (cuerpo: string) => maquetar(documento(cuerpo), medir);
const textos = (hojas: Hoja[]) =>
  hojas.map((h) => h.textos.map((t) => t.t).join(' '));

describe('maquetar', () => {
  it('pone las celdas de una fila a la misma altura, con sus bordes', () => {
    const [hoja] = armar(
      '<table><tr><th>CALLE</th><th>COLONIA</th></tr><tr><td>UNO</td><td>DOS</td></tr></table>',
    );
    const [calle, colonia, uno, dos] = hoja.textos;
    expect([calle.t, colonia.t, uno.t, dos.t]).toEqual([
      'CALLE',
      'COLONIA',
      'UNO',
      'DOS',
    ]);
    expect(calle.negrita).toBe(true);
    expect(uno.y).toBe(dos.y);
    expect(uno.y).toBeGreaterThan(calle.y);
    // Las cuatro celdas y el marco de la tabla.
    expect(hoja.cajas).toHaveLength(5);
  });

  it('un colspan mayor que la tabla llega solo hasta su orilla', () => {
    const [hoja] = armar(
      '<table><tr><th width="33%">A</th><th width="33%">B</th><th width="33%">C</th></tr><tr><th>FECHA</th><td colspan="32">2024</td></tr></table>',
    );
    const orillas = hoja.cajas.map((c) => c.x + c.ancho);
    const c = hoja.cajas.find((k) => k.y > 120 && k.x > 100);
    expect(c && c.x + c.ancho).toBeCloseTo(Math.max(...orillas), 3);
    expect(Math.max(...orillas)).toBeLessThan(PAGINA.ancho - 40);
  });

  it('la raya que abre un título centrado empieza a media hoja, como en la reducida anterior', () => {
    const [normal] = armar('<ol><h1 align="center"> <hr></h1></ol>');
    const [centrada] = armar('<ol><h1 align="center"><hr></h1></ol>');
    expect(normal.lineas[0].x1).toBeCloseTo(62.71);
    expect(centrada.lineas[0].x1).toBeCloseTo(424.27);
  });

  it('si tras la raya no cabe un renglón, la raya no se corre y el texto baja en la otra hoja', () => {
    const casos = Array.from({ length: 30 }, (_, i) =>
      armar(
        `<p>${'<br>'.repeat(25 + i)}</p><ol><h1 align="center"><hr></h1><div>FIN</div></ol>`,
      ),
    );
    const alPie = casos.filter((hojas) => hojas[0].lineas[0]?.y > ABAJO - 15.5);
    expect(alPie.length).toBeGreaterThan(0);
    for (const hojas of alPie) {
      expect(hojas[0].lineas[0].x1).toBeCloseTo(62.71);
      expect(textos(hojas)[1]).toBe('FIN');
      expect(hojas[1].textos[0].y).toBeGreaterThan(130);
    }
  });

  it('los espacios del final no abren una hoja en blanco', () => {
    for (let i = 25; i < 60; i++) {
      const hojas = armar(
        `<p>${'<br>'.repeat(i)}</p><table border="0"><tr><td>FIN</td></tr></table>\n \n`,
      );
      expect(hojas.at(-1)?.textos).toHaveLength(1);
    }
  });

  it('una celda más larga que la hoja continúa en la siguiente, sin perder texto ni salirse', () => {
    const palabras = Array.from({ length: 4000 }, (_, i) => `p${i}`);
    const hojas = armar(
      `<table><tr><td>${palabras.join(' ')}</td></tr></table>`,
    );
    expect(hojas.length).toBeGreaterThan(1);
    expect(textos(hojas).join(' ').split(/\s+/)).toEqual(palabras);
    for (const h of hojas) {
      for (const t of h.textos) expect(t.y).toBeLessThanOrEqual(ABAJO);
      for (const c of h.cajas)
        expect(c.y + c.alto).toBeLessThanOrEqual(ABAJO + 0.01);
    }
    // El borde de abajo solo cierra en la última hoja; el de arriba, en la primera.
    expect(hojas[0].cajas[0].lados).toEqual({ arriba: true, abajo: false });
    expect(hojas[hojas.length - 1].cajas[0].lados).toEqual({
      arriba: false,
      abajo: true,
    });
  });

  it('numera los apartados y el número queda en la hoja y renglón de su título', () => {
    const apartado = (n: number) =>
      `<li><span>APARTADO${n}</span><br><strong>Folio: ${n}</strong></li><table><tr><td>dato</td></tr></table>`;
    const hojas = armar(
      `<ol>${Array.from({ length: 30 }, (_, i) => apartado(i + 1)).join('')}</ol>`,
    );
    expect(hojas.length).toBeGreaterThan(1);
    for (let n = 1; n <= 30; n++) {
      const hoja = hojas.find((h) =>
        h.textos.some((t) => t.t.trim() === `APARTADO${n}`),
      );
      const titulo = hoja?.textos.find((t) => t.t.trim() === `APARTADO${n}`);
      const numero = hoja?.textos.find((t) => t.t === `${n}.`);
      expect(numero?.y).toBe(titulo?.y);
    }
  });
});
