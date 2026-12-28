/**
 * Lectura del HTML de la declaración para el motor pdfkit: entidades, caracteres que
 * admite la letra Helvetica del PDF y espacios, con las mismas reglas que aplicaba TCPDF
 * en el Declaranet anterior.
 */

export interface Nodo {
  tag: string;
  attrs: Record<string, string>;
  hijos: Nodo[];
  texto?: string;
}

/** Trozo de texto con un solo estilo; `\n` es un salto de renglón (`<br>`). */
export interface Tramo {
  t: string;
  negrita: boolean;
}

/** Ancho en puntos de un texto con la letra dada. */
export type Medidor = (t: string, negrita: boolean, cuerpo: number) => number;

export const NBSP = '\u00A0';

// Lo que Helvetica (WinAnsi / cp1252) tiene además de Latin-1.
const CP1252 = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';

// Signos fuera de cp1252 que tienen un equivalente idéntico a la vista.
const PARECIDOS: Record<string, string> = {
  '\u2010': '-',
  '\u2011': '-',
  '\u2012': '–',
  '\u2015': '—',
  '\u2212': '-',
  '\u201B': '‘',
  '\u2032': "'",
  '\u2033': '"',
  '\u2044': '/',
  '\u2215': '/',
  '\u2219': '·',
  '\u2024': '.',
  '\u02BC': '’',
  '\u0131': 'i',
};

/**
 * Deja solo caracteres que el PDF puede imprimir. Los acentos sueltos se unen a su letra,
 * los signos con equivalente se cambian por él, los invisibles se quitan y lo demás (emojis,
 * otros alfabetos) sale como "?", igual que en el sistema anterior.
 */
export function aCp1252(texto: string): string {
  let salida = '';
  for (const c of texto.normalize('NFC')) {
    const n = c.codePointAt(0) as number;
    if (n === 9 || n === 10 || n === 13) salida += ' ';
    else if ((n >= 32 && n < 127) || CP1252.includes(c)) salida += c;
    else if (n === 0xad) continue;
    else if (n >= 0xa0 && n <= 0xff) salida += c;
    else if (PARECIDOS[c]) salida += PARECIDOS[c];
    // Controles, marcas de ancho cero, de dirección, BOM y selectores de variante.
    else if (/[\p{Cc}\p{Cf}\u{FE00}-\u{FE0F}]/u.test(c)) continue;
    else if (/\p{Z}/u.test(c)) salida += ' ';
    else salida += deCompatibilidad(c);
  }
  return salida;
}

// Ligaduras (ﬁ), letras de ancho completo (Ａ), etc.: su forma normal, si se puede imprimir.
function deCompatibilidad(c: string): string {
  const normal = c.normalize('NFKC');
  const imprimible = [...normal].every((x) => {
    const n = x.codePointAt(0) as number;
    return (n >= 32 && n < 127) || (n > 0xa0 && n <= 0xff);
  });
  if (normal !== c && imprimible) return normal;
  // Letras con marcas que Helvetica no tiene (ā, ő): se conserva la letra.
  const base = c.normalize('NFD').replace(/\p{M}/gu, '');
  return /^[\x20-\x7e]+$/.test(base) ? base : '?';
}

const ENTIDADES: Record<string, string> = {
  nbsp: NBSP,
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  aacute: 'á',
  eacute: 'é',
  iacute: 'í',
  oacute: 'ó',
  uacute: 'ú',
  ntilde: 'ñ',
  uuml: 'ü',
  Aacute: 'Á',
  Eacute: 'É',
  Iacute: 'Í',
  Oacute: 'Ó',
  Uacute: 'Ú',
  Ntilde: 'Ñ',
  Uuml: 'Ü',
  iquest: '¿',
  iexcl: '¡',
  ordf: 'ª',
  ordm: 'º',
  deg: '°',
};

/**
 * Entidades HTML a texto, en una sola pasada: lo que el usuario escribió como "&amp;lt;" se
 * queda en "&lt;" y no se decodifica dos veces.
 */
export function decodifica(texto: string): string {
  return texto.replace(
    /&(?:#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6})|([a-zA-Z]+));/g,
    (todo, dec?: string, hex?: string, nombre?: string) => {
      if (nombre) return ENTIDADES[nombre] ?? todo;
      const n = dec ? parseInt(dec, 10) : parseInt(hex as string, 16);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : todo;
    },
  );
}

const BLOQUES =
  'table|tr|td|th|blockquote|dd|div|dl|dt|form|h1|h2|h3|h4|h5|h6|br|hr|li|ol|ul|p';

/**
 * Espacios como los trataba TCPDF (getHtmlDomArray): se descartan los que rodean a los
 * bloques, se conserva uno duro tras abrir o antes de cerrar una etiqueta y el resto se
 * junta en uno solo. De ahí salen las sangrías de títulos y párrafos del PDF anterior.
 */
export function normalizaEspacios(html: string): string {
  return html
    .replace(new RegExp(`<(${BLOQUES})([^>]*)>[\\n\\r\\t]+`, 'g'), '<$1$2>')
    .replace(/[\r\n\t\f\v]/g, ' ')
    .replace(/ +<\/(table|tr|ul|ol|dl)>/g, '</$1>')
    .replace(/ +<\/(td|th|li|dt|dd)>/g, '</$1>')
    .replace(/ +<(tr|td|th|li|dt|dd)/g, '<$1')
    .replace(/ +<(ul|ol|dl|br)/g, '<$1')
    .replace(
      /<\/(table|tr|td|th|blockquote|dd|dt|dl|div|h[1-6]|hr|li|ol|ul|p)> +</g,
      '</$1><',
    )
    .replace(/<([^>/]*)> /g, `<$1>${NBSP}`)
    .replace(/ <\/([^>]*)>/g, `${NBSP}</$1>`)
    .replace(/ {2,}/g, ' ');
}

const VACIAS = new Set(['br', 'hr', 'img', 'meta']);

/** Árbol del `<body>`, con el texto ya decodificado y en caracteres imprimibles. */
export function parseHtml(html: string): Nodo {
  const inicio = html.indexOf('<body>');
  const cuerpo = normalizaEspacios(
    html
      .slice(inicio + 6, html.lastIndexOf('</body>'))
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<\/?t?body>/g, ''),
  );
  const raiz: Nodo = { tag: 'root', hijos: [], attrs: {} };
  const pila: Nodo[] = [raiz];
  const re = /<(\/?)([a-zA-Z0-9]+)((?:"[^"]*"|[^">])*)>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(cuerpo))) {
    const padre = pila[pila.length - 1];
    if (m[4] !== undefined) {
      const texto = aCp1252(decodifica(m[4]));
      padre.hijos.push({ tag: '#text', texto, attrs: {}, hijos: [] });
      continue;
    }
    const tag = m[2].toLowerCase();
    if (m[1]) {
      for (let i = pila.length - 1; i >= 1; i--) {
        if (pila[i].tag === tag) {
          pila.length = i;
          break;
        }
      }
      continue;
    }
    const attrs: Record<string, string> = {};
    for (const a of m[3].matchAll(/([a-zA-Z0-9_-]+)\s*=\s*"([^"]*)"/g))
      attrs[a[1].toLowerCase()] = a[2];
    const nodo: Nodo = { tag, attrs, hijos: [] };
    padre.hijos.push(nodo);
    if (!VACIAS.has(tag) && !m[3].endsWith('/')) pila.push(nodo);
  }
  return raiz;
}

/** Texto de un nodo en tramos, según `<b>`/`<strong>`; el `<br>` queda como `\n`. */
export function tramosDe(n: Nodo, negrita = false): Tramo[] {
  if (n.tag === '#text') return n.texto ? [{ t: n.texto, negrita }] : [];
  if (n.tag === 'br') return [{ t: '\n', negrita }];
  const b = negrita || n.tag === 'b' || n.tag === 'strong';
  return n.hijos.flatMap((h) => tramosDe(h, b));
}

export interface Renglon {
  tramos: Tramo[];
  ancho: number;
  /** Termina por falta de espacio (se justifica) y no por fin de párrafo o `<br>`. */
  sigue: boolean;
}

/**
 * Parte un párrafo en renglones igual que TCPDF: por palabras; en un guion entre letras; y,
 * si una palabra no cabe ni en un renglón completo, por letras. `anchoPalabra` es el ancho a
 * partir del cual una palabra se considera que no cabe en ninguno.
 */
export function parteRenglones(
  tramos: Tramo[],
  cuerpo: number,
  ancho: number,
  anchoPalabra: number,
  medir: Medidor,
): Renglon[] {
  const renglones: Renglon[] = [];
  let actual: Renglon = { tramos: [], ancho: 0, sigue: false };
  let alInicio = true;
  const cierra = (sigue: boolean) => {
    // El espacio con el que termina el renglón no cuenta.
    const ultimo = actual.tramos[actual.tramos.length - 1];
    if (sigue && ultimo && /[ \u00A0]$/.test(ultimo.t)) {
      ultimo.t = ultimo.t.slice(0, -1);
      actual.ancho -= medir(' ', ultimo.negrita, cuerpo);
    }
    actual.sigue = sigue;
    renglones.push(actual);
    actual = { tramos: [], ancho: 0, sigue: false };
    alInicio = true;
  };
  const agrega = (t: string, negrita: boolean) => {
    if (!t) return;
    actual.tramos.push({ t, negrita });
    actual.ancho += medir(t, negrita, cuerpo);
    alInicio = false;
  };

  tramos.forEach(({ t, negrita }, i) => {
    if (t === '\n') return cierra(false);
    // Un trozo de puros espacios vale uno solo, salvo que empiece con espacio duro.
    let resto = /^ [ \u00A0]*$/.test(t) ? ' ' : t;
    while (resto) {
      if (alInicio) resto = resto.replace(/^ [ \u00A0]*/, '');
      if (!resto) break;
      const libre = ancho - actual.ancho;
      const total = medir(resto, negrita, cuerpo);
      const reserva =
        total < libre
          ? reservaSiguiente(tramos, i, resto, total, libre, cuerpo, medir)
          : 0;
      const corte = buscaCorte(
        resto,
        negrita,
        cuerpo,
        libre - reserva,
        anchoPalabra,
        actual.ancho >= medir('.', negrita, cuerpo),
        medir,
      );
      if (!corte) {
        agrega(resto, negrita);
        break;
      }
      agrega(corte.antes, negrita);
      cierra(true);
      resto = corte.despues;
    }
  });
  cierra(false);
  return renglones;
}

// Espacio que se guarda para la palabra que continúa, sin espacio de por medio, en el tramo
// siguiente (p. ej. la coma tras una palabra en negrita), para no separarlas.
function reservaSiguiente(
  tramos: Tramo[],
  i: number,
  texto: string,
  total: number,
  libre: number,
  cuerpo: number,
  medir: Medidor,
): number {
  let pegado = 0;
  for (const s of tramos.slice(i + 1)) {
    if (s.t === '\n') break;
    const palabras = s.t.split(/ +/);
    pegado += medir(palabras[0], s.negrita, cuerpo);
    if (palabras.length > 1) break;
  }
  if (pegado <= 0 || total + pegado < libre) return pegado;
  const palabras = texto.split(' ');
  const ultima = medir(
    palabras[palabras.length - 1],
    tramos[i].negrita,
    cuerpo,
  );
  return palabras.length > 1 ? libre - total + ultima : ultima;
}

function buscaCorte(
  texto: string,
  negrita: boolean,
  cuerpo: number,
  ancho: number,
  anchoPalabra: number,
  empezado: boolean,
  medir: Medidor,
): { antes: string; despues: string } | null {
  let usado = 0;
  let sep = -1;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (c === ' ' || (i > 0 && (c === 'ª' || c === 'º'))) sep = i;
    else if (
      c === '-' &&
      /\p{L}/u.test(texto[i - 1] ?? '') &&
      /\p{L}/u.test(texto[i + 1] ?? '')
    )
      sep = i;
    usado += medir(c, negrita, cuerpo);
    if (usado <= ancho) continue;
    if (sep < 0) {
      if (empezado) return { antes: '', despues: texto };
      const n = Math.max(1, i);
      return { antes: texto.slice(0, n), despues: texto.slice(n) };
    }
    const siguiente = texto.slice(sep).trim().split(/[ ªº]/)[0];
    if (i > 0 && medir(siguiente, negrita, cuerpo) > anchoPalabra)
      return { antes: texto.slice(0, i), despues: texto.slice(i) };
    const guion = texto[sep] === '-';
    return {
      antes: texto.slice(0, sep) + (guion ? '-' : ''),
      despues: texto.slice(guion ? sep + 1 : sep),
    };
  }
  return null;
}
