import {
  aCp1252,
  decodifica,
  normalizaEspacios,
  parseHtml,
  parteRenglones,
  tramosDe,
} from './motor-pdf-texto';

// Cada letra mide 1: los anchos se cuentan en letras.
const medir = (t: string) => t.length;
const renglones = (t: string, ancho: number) =>
  parteRenglones([{ t, negrita: false }], 8, ancho, ancho, medir).map((r) =>
    r.tramos.map((x) => x.t).join(''),
  );

describe('caracteres del PDF', () => {
  it('conserva acentos, eñes, comillas y signos', () => {
    const t = `ÁÉÍÓÚÜÑ áéíóúüñ ¿? ¡! ª º ° § « » “ ” ‘ ’ – — … € $ % & < > ' " / @ #`;
    expect(aCp1252(t)).toBe(t);
  });

  it('une los acentos sueltos a su letra', () => {
    expect(aCp1252('NUN\u0303EZ Jose\u0301')).toBe('NUÑEZ José');
  });

  it('cambia por su equivalente lo que la letra no tiene', () => {
    expect(aCp1252('5 \u2212 3 \u2010 \uFB01n \uFF21 \u0151')).toBe(
      '5 - 3 - fin A o',
    );
  });

  it('quita los invisibles y deja "?" en lo que no se puede imprimir', () => {
    expect(aCp1252('A\u200BB\uFEFFC\u00ADD')).toBe('ABCD');
    expect(aCp1252('hola 😀 日')).toBe('hola ? ?');
    expect(aCp1252('a\tb\nc')).toBe('a b c');
  });
});

describe('entidades HTML', () => {
  it('decodifica las numéricas y las de nombre', () => {
    expect(decodifica('O&#039;CONNOR &quot;X&quot; A &amp; B &#x41;')).toBe(
      `O'CONNOR "X" A & B A`,
    );
  });

  it('no decodifica dos veces lo que escribió el usuario', () => {
    expect(decodifica('&amp;lt;b&amp;gt; &amp;nbsp;')).toBe('&lt;b&gt; &nbsp;');
  });

  it('un "<" escrito por el usuario no se toma como etiqueta', () => {
    const raiz = parseHtml('<html><body><td>A &lt;b&gt; C</td></body></html>');
    expect(tramosDe(raiz)).toEqual([{ t: 'A <b> C', negrita: false }]);
  });
});

describe('espacios y renglones', () => {
  it('junta espacios y descarta los que rodean a los bloques', () => {
    expect(normalizaEspacios('<tr>\n  <td>A \n  B</td>  </tr>')).toBe(
      '<tr><td>A B</td></tr>',
    );
  });

  it('parte por palabras y en el guion entre letras', () => {
    expect(renglones('uno dos tres', 8)).toEqual(['uno dos', 'tres']);
    expect(renglones('sur-norte', 6)).toEqual(['sur-', 'norte']);
    expect(renglones('12-3456', 5)).toEqual(['12-34', '56']);
  });

  it('el espacio suelto con el que termina el párrafo cuenta como uno solo', () => {
    const parte = (ancho: number) =>
      parteRenglones(
        [
          { t: 'UNO DOS', negrita: true },
          { t: ' \u00A0', negrita: false },
        ],
        1,
        ancho,
        ancho,
        (t) => t.length,
      );
    expect(parte(8)).toHaveLength(1);
    // Si ni uno cabe, queda un renglón vacío, como en el PDF anterior.
    expect(parte(7).map((r) => r.ancho)).toEqual([7, 0]);
  });

  it('una palabra más larga que el renglón se parte por letras, sin perder ninguna', () => {
    const larga = 'X'.repeat(23);
    const partes = renglones(larga, 10);
    expect(partes.join('')).toBe(larga);
    expect(Math.max(...partes.map((p) => p.length))).toBeLessThanOrEqual(10);
  });
});
