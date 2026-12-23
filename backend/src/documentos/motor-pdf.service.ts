import { Injectable } from '@nestjs/common';
import { readFileSync } from 'fs';
import * as path from 'path';
import PDFDocument from 'pdfkit';

/**
 * Motor de PDF de la declaración con pdfkit (sin navegador). Dibuja el HTML de
 * `generarHtml` en coordenadas pt con las constantes validadas al pixel contra el
 * PDF del Declaranet anterior (misma Helvetica no embebida que el TCPDF viejo).
 *
 * Es autosuficiente: parsea el HTML y pinta encabezado, pie "Página X/Y", títulos,
 * párrafos (con negritas en línea) y tablas. No usa Chromium ni las opciones de
 * cabecera/pie de Puppeteer. Se mantiene como alternativa ligera; el motor activo
 * se elige en GeneradorPdfService según PDF_MOTOR.
 */

const mm = (v: number): number => (v / 25.4) * 72;

const PAGINA = { w: 841.89, h: 595.28 };
const MARGEN = { izq: mm(8), top: mm(40.39), der: mm(15), bot: mm(25) };
const CONTENIDO = { top: MARGEN.top, bot: PAGINA.h - MARGEN.bot };
const ENC = { x: mm(16), y: mm(10), ancho: mm(270) };
const OL_IZQ = MARGEN.izq + 41; // 63.68 (padding-left 41pt de ol)
const TAB_IZQ = OL_IZQ + 3.75; // 67.43 (margin-left 3.75pt de la tabla)
const GRIS = '#d2d3d5';
const RH = 13.9; // alto de fila de 1 línea (promedio 13.4–13.9 del viejo)
const FS_CELL = 7.7; // fuente de celdas td/th: el viejo hereda body 7.7pt (NO 8pt)
const GRID_DEF = 725;
const GRID_33 = 717.75;
const ANCHOS: Record<string, number> = {
  '15%': 108.75,
  '33%': 239.25,
  '45%': 326.25,
  '55%': 398.75,
  '66%': 478.5,
  '85%': 616.25,
  '99%': 717.75,
};

interface Nodo {
  tag: string;
  attrs: Record<string, string>;
  hijos: Nodo[];
  texto?: string;
}
interface Celda {
  t: string;
  w: number | null;
  wkey?: string;
  span: number;
  th: boolean;
  align?: string;
}
interface Run {
  t: string;
  bold: boolean;
}

const VACIAS = new Set(['br', 'hr', 'img', 'meta']);

function parse(html: string): Nodo {
  html = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<style[\s\S]*?<\/style>/i, '');
  const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'));
  const re = /<\/?([a-zA-Z0-9]+)([^>]*?)\/?>|([^<]+)/g;
  const raiz: Nodo = { tag: 'root', hijos: [], attrs: {} };
  const pila: Nodo[] = [raiz];
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) {
    if (m[3] !== undefined) {
      const txt = m[3];
      if (txt.trim() !== '' || /[ \t]/.test(txt)) {
        pila[pila.length - 1].hijos.push({
          tag: '#text',
          texto: txt,
          attrs: {},
          hijos: [],
        });
      }
      continue;
    }
    const cierre = m[0][1] === '/';
    const tag = m[1].toLowerCase();
    if (cierre) {
      for (let i = pila.length - 1; i >= 1; i--) {
        if (pila[i].tag === tag) {
          pila.length = i;
          break;
        }
      }
      continue;
    }
    const attrs: Record<string, string> = {};
    let a: RegExpExecArray | null;
    const ra = /([a-zA-Z0-9_-]+)\s*=\s*"([^"]*)"/g;
    while ((a = ra.exec(m[2]))) attrs[a[1].toLowerCase()] = a[2];
    const nodo: Nodo = { tag, attrs, hijos: [] };
    pila[pila.length - 1].hijos.push(nodo);
    if (!VACIAS.has(tag) && m[0][m[0].length - 2] !== '/') pila.push(nodo);
  }
  return raiz;
}

function textoDe(n: Nodo): string {
  if (n.tag === '#text') return n.texto ?? '';
  if (n.tag === 'br') return '\u0002';
  return (n.hijos || []).map(textoDe).join('');
}

// Tramos de texto con bandera de negrita, para respetar <b>/<strong> en línea.
function runsDe(n: Nodo, bold?: boolean): Run[] {
  if (n.tag === '#text') return [{ t: n.texto ?? '', bold: !!bold }];
  if (n.tag === 'br') return [{ t: '\u0002', bold: !!bold }];
  const b = bold || n.tag === 'b' || n.tag === 'strong';
  let out: Run[] = [];
  for (const c of n.hijos || []) out = out.concat(runsDe(c, b));
  return out;
}

function limpia(s: string): string {
  return s
    .replace(/&nbsp;/g, '\u00A0')
    .replace(/&aacute;/g, 'á')
    .replace(/&eacute;/g, 'é')
    .replace(/&iacute;/g, 'í')
    .replace(/&oacute;/g, 'ó')
    .replace(/&uacute;/g, 'ú')
    .replace(/&ntilde;/g, 'ñ')
    .replace(/&Aacute;/g, 'Á')
    .replace(/&Eacute;/g, 'É')
    .replace(/&Iacute;/g, 'Í')
    .replace(/&Oacute;/g, 'Ó')
    .replace(/&Uacute;/g, 'Ú')
    .replace(/&Ntilde;/g, 'Ñ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/[ \t\r\n\f\v]+/g, ' '); // colapsa solo ASCII; conserva \u00A0 (sangría &nbsp;)
}

interface OpcionesParrafo {
  size?: number;
  align?: string;
  izq?: number;
  ancho?: number | null;
  bold?: boolean;
  lh?: number | null;
  ws?: number;
  indent?: number;
}

class Motor {
  doc: PDFKit.PDFDocument;
  chunks: Buffer[] = [];
  private readonly finPromesa: Promise<void>;
  // Data URI del encabezado; pdfkit cachea las imágenes por su clave de cadena, así que
  // pasando la MISMA cadena en cada hoja se incrusta una sola vez (no 16) y el PDF queda
  // ligero (clave para el escenario de 2500 descargas).
  private readonly encDataUri: string;
  paginas = 0;
  y = 0;
  seccion = 0;
  trasTabla = false;
  // Tablas de patrimonio+intereses el viejo las dibuja con filas de 13.6 (frente 13.9).
  compacta = false;
  private ols = 0;

  constructor(encDataUri: string) {
    this.doc = new PDFDocument({
      size: [PAGINA.w, PAGINA.h],
      margin: 0,
      bufferPages: true,
    });
    this.doc.on('data', (c: Buffer) => this.chunks.push(c));
    this.finPromesa = new Promise((r) => this.doc.on('end', () => r()));
    this.encDataUri = encDataUri;
    this.hoja();
  }

  private hoja(): void {
    if (this.paginas > 0)
      this.doc.addPage({ size: [PAGINA.w, PAGINA.h], margin: 0 });
    this.paginas++;
    this.doc.image(this.encDataUri, ENC.x, ENC.y, { width: ENC.ancho });
    this.y = CONTENIDO.top;
  }

  private asegura(alto: number): void {
    if (this.y + alto > CONTENIDO.bot) this.hoja();
  }

  // título de sección: número colgante "N." a la izquierda + texto (envuelve) + Folio.
  // Viejo: "N." en OL_IZQ-12; texto 1a línea en OL_IZQ+4.6 (líneas envueltas en OL_IZQ);
  // Folio alineado con la 1a línea; pitch 12.5pt (Helvetica 10 bold).
  titulo(numero: string, texto: string, folio: string): void {
    const ancho = GRID_DEF,
      indent = 4.6,
      gap = 0.6;
    this.doc.font('Helvetica-Bold').fontSize(10).fillColor('#000');
    const h = this.doc.heightOfString(texto, { width: ancho, indent, lineGap: gap });
    // El viejo (TCPDF, orphans:1) coloca el título por la altura de su glifo, no por la caja de
    // línea (12.5pt), y deja que el Folio pase a la siguiente hoja (p.ej. ADEUDOS al pie de la 9).
    this.asegura(h - 2.6);
    const y0 = this.y;
    this.doc.text(numero + '.', OL_IZQ - 12, y0, { lineBreak: false });
    this.doc.text(texto, OL_IZQ, y0, {
      width: ancho,
      indent,
      lineGap: gap,
      align: 'left',
    });
    this.y = y0 + h;
    if (folio) {
      this.asegura(12.5);
      this.doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .text(folio, OL_IZQ + indent, this.y, { lineBreak: false });
      this.y += 12.5;
    }
    this.y += 7.2;
  }

  tabla(filas: Celda[][]): void {
    // Ancho explícito visto por cada colspan≥2 (para prestarlo a filas "C. TOTAL"
    // que traen colspan sin width, como el viejo resuelve el ancho entre filas).
    const anchoPorSpan: Record<number, number> = {};
    for (const fila of filas)
      for (const c of fila)
        if (c.w != null && c.span >= 2 && anchoPorSpan[c.span] == null)
          anchoPorSpan[c.span] = c.w;
    // Ancho de cuadrícula ÚNICO para toda la tabla: si alguna fila trae 33% (datos
    // generales), todas usan ese ancho para que th y td alineen su borde derecho.
    const g = filas.some((f) => f.some((c) => c.wkey === '33%'))
      ? GRID_33
      : GRID_DEF;
    const unidad = g / 3;
    for (const fila of filas) {
      const anchos: number[] = fila.map((c) =>
        c.w != null
          ? c.w
          : c.span >= 2 && anchoPorSpan[c.span] != null
            ? anchoPorSpan[c.span]
            : (null as unknown as number),
      );
      const presto = anchos.some((a, i) => a != null && fila[i].w == null);
      if (presto) {
        const conocido = anchos.reduce((s, a) => s + (a || 0), 0);
        const spanLibre = fila.reduce(
          (s, c, i) => s + (anchos[i] == null ? c.span : 0),
          0,
        );
        const ur = spanLibre > 0 ? Math.max(0, g - conocido) / spanLibre : unidad;
        fila.forEach((c, i) => {
          if (anchos[i] == null) anchos[i] = ur * c.span;
        });
      } else {
        fila.forEach((c, i) => {
          if (anchos[i] == null) anchos[i] = unidad * c.span;
        });
      }
      // Tope: ninguna celda pasa del ancho que queda en la cuadrícula (p.ej. un colspan
      // erróneo de 32 en el dato); el viejo (TCPDF) también lo recorta a la fila.
      let usado = 0;
      for (let i = 0; i < anchos.length; i++) {
        const cap = Math.min(anchos[i], Math.max(0, g - usado));
        anchos[i] = cap;
        usado += cap;
      }
      let maxLineas = 1;
      const lineasCel: number[] = [];
      fila.forEach((c, i) => {
        const ls = this.lineas(c.t, anchos[i] - 4, c.th);
        lineasCel[i] = ls;
        if (ls > maxLineas) maxLineas = ls;
      });
      // El viejo dibuja las tablas de patrimonio+intereses (de "Bienes inmuebles" en
      // adelante) con filas de 13.6; datos generales y el frente usan 13.9.
      const base1 = this.compacta ? 13.6 : RH;
      const alto = Math.max(base1, base1 + (maxLineas - 1) * 9.1);
      this.asegura(alto);
      let x = TAB_IZQ;
      fila.forEach((c, i) => {
        if (c.th) this.doc.rect(x, this.y, anchos[i], alto).fill(GRIS);
        x += anchos[i];
      });
      x = TAB_IZQ;
      this.doc.lineWidth(0.75).strokeColor('#000');
      fila.forEach((c, i) => {
        this.doc.rect(x, this.y, anchos[i], alto).stroke();
        x += anchos[i];
      });
      x = TAB_IZQ;
      fila.forEach((c, i) => {
        const w = anchos[i];
        // Centrado vertical: el viejo (TCPDF) centra el texto en la fila; una celda de 1 línea
        // en una fila alta (porque otra tiene 2) NO se pega arriba, va al centro.
        const cl = lineasCel[i];
        const yText = this.y + (alto - cl * 9.1) / 2;
        this.doc
          .font(c.th ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(FS_CELL)
          .fillColor('#000')
          .text(c.t, x + 2, yText, {
            width: w - 4,
            align: (c.align as 'left' | 'right' | 'center') || 'left',
            lineBreak: true,
          });
        x += w;
      });
      this.y += alto;
    }
  }

  private lineas(t: string, w: number, bold?: boolean): number {
    this.doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(FS_CELL);
    const h = this.doc.heightOfString(t || ' ', { width: w });
    return Math.max(1, Math.round(h / 10));
  }

  espacio(p: number): void {
    this.y += p;
  }

  // Espacio entre <ol>. ol#0 (CONTRALOR/preámbulo) y ol#1 (secciones completa) se afinan
  // para quitar el offset ~+6 del frente; ol#2+ (intereses) conserva 23.4.
  entreOl(): void {
    const n = this.ols;
    this.y += n === 0 ? 17.2 : n === 1 ? 20.5 : 23.4;
    this.ols = n + 1;
  }

  marcaOl(): void {
    this.ols++;
  }

  parrafo(t: string, opts: OpcionesParrafo = {}): void {
    const {
      size = 7.7,
      align = 'justify',
      izq = OL_IZQ,
      ancho = null,
      bold = false,
      lh = null,
      ws = 0,
    } = opts;
    const w = ancho != null ? ancho : PAGINA.w - MARGEN.der - izq;
    const gap = lh ? lh - size : 0;
    this.doc
      .font(bold ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(size)
      .fillColor('#000');
    const h = this.doc.heightOfString(t, {
      width: w,
      align: align as 'left' | 'right' | 'center' | 'justify',
      lineGap: gap,
      wordSpacing: ws,
    });
    this.asegura(h);
    this.doc.text(t, izq, this.y, {
      width: w,
      align: align as 'left' | 'right' | 'center' | 'justify',
      lineGap: gap,
      wordSpacing: ws,
    });
    this.y += h;
  }

  // Párrafo con tramos en negrita en línea (<b>/<strong>). La altura se mide con el
  // texto plano; los tramos se pintan encadenados con continued.
  parrafoRico(runs: Run[], opts: OpcionesParrafo = {}): void {
    const {
      size = 8,
      align = 'justify',
      izq = OL_IZQ,
      ancho = null,
      lh = null,
      ws = 0,
      indent = 0,
    } = opts;
    const w = ancho != null ? ancho : PAGINA.w - MARGEN.der - izq;
    const gap = lh ? lh - size : 0;
    const limpios = runs
      .map((r) => ({ t: limpia(r.t), bold: r.bold }))
      .filter((r) => r.t !== '');
    if (!limpios.length) return;
    const plano = limpios.map((r) => r.t).join('');
    this.doc.font('Helvetica').fontSize(size);
    const h = this.doc.heightOfString(plano, {
      width: w,
      align: align as 'left' | 'right' | 'center' | 'justify',
      lineGap: gap,
      wordSpacing: ws,
      indent,
    });
    this.asegura(h);
    const y0 = this.y;
    limpios.forEach((r, i) => {
      this.doc
        .font(r.bold ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(size)
        .fillColor('#000');
      this.doc.text(
        r.t,
        i === 0 ? izq : this.doc.x,
        i === 0 ? y0 : this.doc.y,
        {
          width: w,
          align: align as 'left' | 'right' | 'center' | 'justify',
          lineGap: gap,
          wordSpacing: ws,
          indent: i === 0 ? indent : 0,
          continued: i < limpios.length - 1,
        },
      );
    });
    this.y = y0 + h;
  }

  // Una sola línea con tramos en negrita, alineada por posición (evita el solape de
  // pdfkit al encadenar tramos con align:right).
  lineaRica(
    runs: Run[],
    {
      size = 8,
      align = 'left',
      izq = OL_IZQ,
      derecha,
    }: { size?: number; align?: string; izq?: number; derecha?: number } = {},
  ): void {
    const anchos = runs.map((r) => {
      this.doc.font(r.bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(size);
      return this.doc.widthOfString(r.t);
    });
    const total = anchos.reduce((s, a) => s + a, 0);
    let x =
      align === 'right' ? (derecha != null ? derecha : izq + 725) - total : izq;
    this.asegura(size + 4);
    const y = this.y;
    runs.forEach((r, i) => {
      this.doc
        .font(r.bold ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(size)
        .fillColor('#000')
        .text(r.t, x, y, { lineBreak: false });
      x += anchos[i];
    });
    this.y = y + size + 2;
  }

  async finalizar(): Promise<Buffer> {
    const r = this.doc.bufferedPageRange();
    for (let i = 0; i < r.count; i++) {
      this.doc.switchToPage(r.start + i);
      this.doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor('#000')
        .text('Página ' + (i + 1) + '/' + r.count, 762.7, 562, {
          lineBreak: false,
        });
    }
    this.doc.end();
    await this.finPromesa;
    return Buffer.concat(this.chunks);
  }
}

function estiloAlign(style?: string): string | undefined {
  if (!style) return undefined;
  const m = /text-align\s*:\s*(right|center|left|justify)/i.exec(style);
  return m ? m[1].toLowerCase() : undefined;
}

function celdasDeFila(tr: Nodo): Celda[] {
  const cels: Celda[] = [];
  for (const c of tr.hijos) {
    if (c.tag !== 'td' && c.tag !== 'th') continue;
    const wkey = c.attrs.width;
    const w = ANCHOS[wkey] ?? null;
    const span = parseInt(c.attrs.colspan || '1', 10);
    // Los saltos de formato del HTML se colapsan como espacio; solo el <br> parte línea.
    let t = limpia(textoDe(c));
    // recorta solo ASCII; conserva la sangría de &nbsp; (\u00A0) al inicio
    const trimA = (s: string) =>
      s.replace(/^[ \t\r\n\f\v]+|[ \t\r\n\f\v]+$/g, '');
    t = t
      .split('\u0002')
      .map(trimA)
      .filter((s) => s !== '')
      .join('\n');
    const align = c.attrs.align || estiloAlign(c.attrs.style);
    cels.push({ t, w, wkey, span, th: c.tag === 'th', align });
  }
  return cels;
}

function renderBuffer(html: string, encDataUri: string): Promise<Buffer> {
  const raiz = parse(html);
  const M = new Motor(encDataUri);
  const body = raiz;

  function renderTablaNodo(sub: Nodo): void {
    const filas: Celda[][] = [];
    for (const tb of sub.hijos) {
      const trs = tb.tag === 'tbody' ? tb.hijos : [tb];
      for (const tr of trs) {
        if (tr.tag === 'tr') {
          const cs = celdasDeFila(tr);
          if (cs.length) filas.push(cs);
        }
      }
    }
    if (filas.length) {
      M.tabla(filas);
      M.trasTabla = true;
    }
  }

  function renderLi(li: Nodo): void {
    if (M.trasTabla) {
      M.espacio(13);
      M.trasTabla = false;
    }
    const span = li.hijos.find((x) => x.tag === 'span');
    const strong = li.hijos.find((x) => x.tag === 'strong');
    const titulo = span ? limpia(textoDe(span)).trim() : '';
    const folio = strong ? limpia(textoDe(strong)).trim() : '';
    if (titulo) {
      M.seccion++;
      // Tablas de patrimonio: el viejo las dibuja con filas de 13.6 (intereses/frente 13.9).
      M.compacta =
        /BIENES INMUEBLES|VEH.CULOS|BIENES MUEBLES|INVERSIONES|ADEUDOS|PR.STAMO/i.test(
          titulo,
        );
      M.titulo(String(M.seccion), titulo, folio);
    } else if (folio) {
      M.parrafo(folio, { size: 8, bold: true, izq: OL_IZQ });
    } else {
      const t = limpia(textoDe(li)).trim();
      if (t) M.parrafo(t, { size: 7.7, izq: OL_IZQ });
    }
  }

  function procesarOl(ol: Nodo): void {
    // Si el <ol> empieza con un h1 (bloque "DECLARACIÓN DE INTERESES"), el propio h1 ya
    // aporta su margen superior; no se suma además el espacio entre <ol>.
    if (!ol.hijos.some((x) => x.tag === 'h1' && ol.hijos.indexOf(x) <= 1))
      M.entreOl();
    else M.marcaOl();
    M.seccion = 0;
    ol.hijos.forEach((sub, idx) => {
      if (sub.tag === 'li') renderLi(sub);
      else if (sub.tag === 'table') renderTablaNodo(sub);
      else if (sub.tag === 'h1') {
        const t = limpia(textoDe(sub)).trim();
        const hr = sub.hijos.some((x) => x.tag === 'hr');
        M.espacio(idx <= 1 ? 24 : 18);
        // h1 sin align explícito va a la izquierda (p.ej. "CADENA ORIGINAL").
        if (t)
          M.parrafo(t, {
            size: 12,
            align: sub.attrs.align || 'left',
            bold: true,
            izq: OL_IZQ,
            ancho: GRID_DEF,
            lh: 15,
          });
        if (hr) {
          M.doc
            .lineWidth(0.75)
            .strokeColor('#000')
            .moveTo(OL_IZQ, M.y + 2)
            .lineTo(OL_IZQ + GRID_DEF, M.y + 2)
            .stroke();
          M.espacio(8);
        }
        M.espacio(4);
        M.trasTabla = false;
      } else if (sub.tag === 'span') {
        const c = limpia(textoDe(sub)).replace(/\u0002/g, '\n').trim();
        if (sub.attrs.class === 'centrado') {
          M.espacio(11); // el <br> previo
          M.parrafo(c, {
            size: 10,
            align: 'center',
            bold: true,
            izq: OL_IZQ + 39.6,
            ancho: GRID_DEF - 39.6,
            lh: 12.5,
          });
        } else M.parrafo(c, { size: 10, align: 'left', bold: true, lh: 12.5 });
      } else if (sub.tag === 'div') {
        M.espacio(9.2);
        const runs = runsDe(sub).map((r) => ({
          t: r.t.replace(/\u0002/g, '\n'),
          bold: r.bold,
        }));
        M.parrafoRico(runs, {
          size: 8.0,
          align: 'justify',
          lh: 8.8,
          ws: 0,
          ancho: 731.2,
          indent: 6.3,
        });
      }
    });
  }

  // Tabla sin bordes alineada a la derecha (línea de resumen, p.ej. "Fecha de entrega").
  function renderTablaSuelta(tabla: Nodo): void {
    const align = tabla.attrs.align || 'left';
    for (const tb of tabla.hijos) {
      const trs = tb.tag === 'tbody' ? tb.hijos : [tb];
      for (const tr of trs) {
        if (tr.tag !== 'tr') continue;
        for (const c of tr.hijos) {
          if (c.tag !== 'td' && c.tag !== 'th') continue;
          const runs = runsDe(c)
            .map((r) => ({ t: limpia(r.t.replace(/\u0002/g, ' ')), bold: r.bold }))
            .filter((r) => r.t !== '');
          if (!runs.length) continue;
          M.espacio(12);
          M.lineaRica(runs, {
            size: 8,
            align: c.attrs.align || align,
            izq: OL_IZQ,
            derecha: OL_IZQ + GRID_DEF,
          });
        }
      }
    }
  }

  function walk(n: Nodo): void {
    for (const ch of n.hijos) {
      if (ch.tag === 'ol') procesarOl(ch);
      else if (ch.tag === 'table') renderTablaSuelta(ch);
      else if (ch.hijos && ch.hijos.length) walk(ch);
    }
  }

  walk(body);
  return M.finalizar();
}

@Injectable()
export class MotorPdfService {
  // Carpetas hermanas de este módulo (src/ en desarrollo y pruebas, dist/ compilado).
  private readonly raiz = path.resolve(__dirname, '..');
  private encabezado: string | null = null;

  // Data URI del encabezado (se lee una vez), para incrustarlo una sola vez por PDF.
  private imagenEncabezado(): string {
    if (!this.encabezado) {
      const b64 = readFileSync(
        path.join(this.raiz, 'assets', 'img', 'encabezado.jpg'),
      ).toString('base64');
      this.encabezado = `data:image/jpeg;base64,${b64}`;
    }
    return this.encabezado;
  }

  /** Genera el PDF de la declaración a partir del HTML de `generarHtml`. */
  async generar(html: string): Promise<Buffer> {
    return renderBuffer(html, this.imagenEncabezado());
  }
}
