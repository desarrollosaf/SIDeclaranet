import {
  Medidor,
  NBSP,
  Nodo,
  parseHtml,
  parteRenglones,
  Renglon,
  Tramo,
  tramosDe,
} from './motor-pdf-texto';

/**
 * Acomodo de la declaración en hojas: recibe el HTML y devuelve qué se dibuja y dónde, sin
 * tocar el PDF. Sigue las reglas de TCPDF 6.3 (el generador del Declaranet anterior) para
 * que renglones, filas y cortes de hoja caigan en el mismo lugar. Todo en puntos, con `y`
 * hacia abajo.
 */

export interface TextoHoja {
  x: number;
  /** Línea base del renglón. */
  y: number;
  t: string;
  negrita: boolean;
  cuerpo: number;
  /** Espacio que se suma a cada blanco para justificar. */
  extra: number;
}

export interface CajaHoja {
  x: number;
  y: number;
  ancho: number;
  alto: number;
  relleno?: string;
  /** Lados que se trazan; una fila partida entre hojas queda abierta en el corte. */
  lados: { arriba: boolean; abajo: boolean };
}

export interface LineaHoja {
  x1: number;
  x2: number;
  y: number;
}

export interface Hoja {
  textos: TextoHoja[];
  cajas: CajaHoja[];
  lineas: LineaHoja[];
}

const mm = (v: number): number => (v * 72) / 25.4;

export const PAGINA = { ancho: 841.89, alto: 595.28 };
const ARRIBA = mm(40);
const ABAJO = PAGINA.alto - mm(25);
const DERECHA = PAGINA.ancho - mm(15);
const TEXTO_X = 62.71; // borde del texto dentro de la lista
const SANGRIA_LISTA = 40.03; // la segunda lista anidada se recorre otra vez
const NUMERO_DER = 59.98; // el "N." del título termina aquí
const RELLENO_TEXTO = 5.67; // TCPDF parte los renglones a un ancho y justifica a este menos
const TABLA_DER = 792.05; // hasta aquí llega el 100 % de una tabla
const RESUMEN_DER = 791.6; // y hasta aquí la línea "Fecha de entrega"
const CUERPO_BASE = 7.7;
const RELLENO = 2; // cellpadding
const RAYA_CORRIDA = 361.56; // la raya de un título centrado empieza a media hoja
const GRIS_TH = '#d2d3d5';

const interlinea = (cuerpo: number): number => cuerpo * 1.25;
// De la parte alta del renglón a su línea base. La negrita baja un poco más.
const base = (cuerpo: number, negrita: boolean): number =>
  cuerpo * (negrita ? 0.99125 : 0.9775);
// Lo que baja un renglón de texto normal cuando entra una negrita a la mitad.
const bajaNegrita = (cuerpo: number): number => cuerpo * 0.01375;
// Lo que sube un título (10 pt) escrito tras un espacio de la lista (de menor cuerpo).
const subeTitulo = (cuerpo: number): number => 0.99 * (10 - cuerpo) + 0.12;

type Alineacion = 'L' | 'C' | 'R' | 'J';

interface Contexto {
  cuerpo: number;
  alineacion: Alineacion;
  x: number;
  /** Todo el bloque va en negrita (títulos, `<th>`). */
  negrita?: boolean;
}

interface Celda {
  tramos: Tramo[];
  x: number;
  ancho: number;
  alineacion: Alineacion;
  negrita: boolean;
  relleno?: string;
}

interface FilaPuesta {
  celdas: Celda[];
  hojaIni: number;
  yIni: number;
  hojaFin: number;
  yFin: number;
}

export function maquetar(html: string, medir: Medidor): Hoja[] {
  return new Maqueta(medir, cuerpoDeLista(html)).componer(parseHtml(html));
}

// La completa pone la lista a 8 pt; la reducida la dejaba en los 7.7 pt del body.
function cuerpoDeLista(html: string): number {
  const m = /\bol\s*\{[^}]*?font-size:\s*([\d.]+)pt/.exec(html);
  return m ? parseFloat(m[1]) : CUERPO_BASE;
}

class Maqueta {
  private readonly hojas: Hoja[] = [];
  private y = 0;
  // Alto que TCPDF exige libre para no saltar de hoja al empezar el siguiente elemento.
  private pendiente = 0;
  // Separación entre bloques ya aplicada; el siguiente bloque solo añade lo que falte.
  private separacion = 0;
  private trasTabla = false;
  private trasEspacio = false;
  private nivelLista = 0;
  private numero = 0;
  // La plantilla anterior cerraba un </span> de más en "Ingresos netos": desde ahí, los
  // apartados siguientes usan otra letra y otra separación entre listas.
  private trasIngresos = false;
  private restoDeLista = false;
  private rotuloAbierto = false;

  constructor(
    private readonly medir: Medidor,
    private readonly cuerpoLista: number,
  ) {
    this.nuevaHoja();
  }

  componer(raiz: Nodo): Hoja[] {
    this.bloques(raiz.hijos, {
      cuerpo: CUERPO_BASE,
      alineacion: 'L',
      x: TEXTO_X,
    });
    // Los espacios del final de la plantilla no abren una hoja en blanco.
    const { textos, cajas, lineas } = this.hoja;
    if (
      this.cuerpoLista === CUERPO_BASE &&
      this.hojas.length > 1 &&
      !textos.length &&
      !cajas.length &&
      !lineas.length
    )
      this.hojas.pop();
    return this.hojas;
  }

  // ---------------------------------------------------------------- hojas y espacio

  private nuevaHoja(): void {
    this.hojas.push({ textos: [], cajas: [], lineas: [] });
    this.y = ARRIBA;
  }

  private get hoja(): Hoja {
    return this.hojas[this.hojas.length - 1];
  }

  private cabe(alto: number): boolean {
    return this.y + alto <= ABAJO + 0.001;
  }

  /** Salta de hoja si no queda `alto`; devuelve si saltó. */
  private exige(alto: number): boolean {
    if (this.cabe(alto)) return false;
    this.nuevaHoja();
    return true;
  }

  // ---------------------------------------------------------------- bloques

  private bloques(nodos: Nodo[], ctx: Contexto): void {
    let enLinea: Tramo[] = [];
    const vuelca = () => {
      const tramos = enLinea;
      enLinea = [];
      if (!tramos.length) return;
      if (tramos.some((r) => r.t.replace(/[ \u00A0]/g, '') !== ''))
        this.parrafo(tramos, ctx);
      else this.espacioSuelto(this.cuerpoActual(ctx));
    };
    nodos.forEach((n, i) => {
      const esEnLinea = ['#text', 'b', 'strong'].includes(n.tag);
      if (esEnLinea) {
        enLinea.push(...tramosDe(n));
        return;
      }
      vuelca();
      this.bloque(n, ctx, nodos.slice(i + 1));
    });
    vuelca();
  }

  private bloque(n: Nodo, ctx: Contexto, siguientes: Nodo[]): void {
    switch (n.tag) {
      case 'br':
        this.exige(this.pendiente);
        this.separa(interlinea(this.cuerpoActual(ctx)), 0);
        return;
      case 'ol':
        return this.lista(n, ctx, siguientes);
      case 'li':
        return this.apartado(n);
      case 'span':
        return this.rotulo(n, ctx);
      case 'h1':
        return this.encabezado(n, ctx);
      case 'hr':
        this.exige(this.pendiente);
        this.y += interlinea(12) + 0.5;
        // Tras la raya va un renglón vacío: si no cabe pasa a la otra hoja y la raya no se corre.
        this.raya(
          ctx.alineacion === 'C' &&
            !this.trasEspacio &&
            this.cabe(0.5 + interlinea(ctx.cuerpo)),
        );
        this.y += 0.5;
        this.separacion = 0.5;
        this.exige(interlinea(ctx.cuerpo));
        return;
      case 'div':
        return this.division(n, ctx);
      case 'table':
        if (n.attrs.border === '0') return this.resumen(n);
        return this.tabla(n, ctx);
      default:
        this.bloques(n.hijos, ctx);
    }
  }

  // Si un título centrado empieza con la raya (la reducida), TCPDF la corre hasta la orilla de
  // la hoja; con un espacio antes (la completa) la deja en su lugar.
  private raya(corrida: boolean): void {
    this.hoja.lineas.push({
      x1: TEXTO_X + (corrida ? RAYA_CORRIDA : 0),
      x2: corrida ? PAGINA.ancho : DERECHA,
      y: this.y,
    });
  }

  // Hueco antes de un bloque: `linea` cierra lo anterior y `extra` es el margen propio.
  private separa(linea: number, extra: number): void {
    if (this.separacion <= 0 && !this.trasTabla) this.y += linea;
    this.margen(extra);
  }

  private margen(extra: number): void {
    if (extra >= this.separacion) {
      this.y += extra - this.separacion;
      this.separacion = extra;
    }
    this.trasTabla = false;
    this.trasEspacio = false;
  }

  // Los espacios sueltos entre etiquetas no se ven, pero ocupan renglón y reinician la
  // separación.
  private espacioSuelto(cuerpo: number): void {
    this.exige(Math.max(this.pendiente, interlinea(cuerpo)));
    this.separacion = 0;
    this.trasTabla = false;
    this.trasEspacio = true;
  }

  private cuerpoActual(ctx: Contexto): number {
    return this.restoDeLista && this.nivelLista > 0 ? CUERPO_BASE : ctx.cuerpo;
  }

  private lista(n: Nodo, ctx: Contexto, siguientes: Nodo[]): void {
    const alto = interlinea(this.cuerpoLista);
    this.exige(this.pendiente);
    this.separa(interlinea(ctx.cuerpo), alto);
    // Con el mismo cuerpo que el body, TCPDF no recalcula el alto y no exige nada.
    if (this.cuerpoLista !== CUERPO_BASE) this.pendiente = alto;
    this.nivelLista++;
    this.numero = 0;
    // La plantilla anterior dejaba un espacio antes del primer apartado de la lista.
    if (n.hijos[0]?.tag === 'li') this.espacioSuelto(this.cuerpoLista);
    this.bloques(n.hijos, {
      cuerpo: this.cuerpoLista,
      alineacion: this.cuerpoLista === CUERPO_BASE ? 'L' : 'J',
      x: ctx.x + (this.nivelLista > 1 ? SANGRIA_LISTA : 0),
    });
    this.exige(this.pendiente);
    this.nivelLista--;
    this.pendiente = 0;
    this.trasTabla = false;
    this.restoDeLista = false;
    if (this.nivelLista > 0) return;
    const ultima = !siguientes.some((s) => s.tag === 'ol');
    let linea = interlinea(CUERPO_BASE);
    if (this.trasIngresos) linea = ultima ? alto : interlinea(12);
    if (this.rotuloAbierto) linea = interlinea(10);
    // Al volver a una letra de otro tamaño, TCPDF exige un renglón de esa letra.
    if (!this.rotuloAbierto && linea !== alto) this.exige(linea);
    this.rotuloAbierto = false;
    this.y += linea;
    this.margen(alto);
  }

  // Rótulos a 10 pt en negrita: "CONTRALOR DEL PODER…" y el título centrado.
  private rotulo(n: Nodo, ctx: Contexto): void {
    const centrado = n.attrs.class === 'centrado';
    this.renglones(this.parte(tramosDe(n, true), 10, ctx.x), {
      cuerpo: 10,
      alineacion: centrado ? 'C' : 'L',
      x: ctx.x + (centrado ? SANGRIA_LISTA : 0),
      negrita: true,
    });
    this.rotuloAbierto = centrado;
    // Lo que sigue vuelve a la letra de la lista, más chica y alineada al renglón.
    if (!centrado) this.y += subeTitulo(ctx.cuerpo);
  }

  private encabezado(n: Nodo, ctx: Contexto): void {
    const alto = interlinea(12);
    if (!this.trasEspacio) this.exige(alto);
    this.separa(interlinea(ctx.cuerpo), alto * 0.6);
    this.pendiente = alto;
    const alineacion = n.attrs.align === 'center' ? 'C' : 'L';
    const conLinea = n.hijos.some((h) => h.tag === 'hr');
    if (conLinea) this.bloques(n.hijos, { cuerpo: 12, alineacion, x: ctx.x });
    else
      this.renglones(this.parte(tramosDe(n, true), 12, ctx.x), {
        cuerpo: 12,
        alineacion,
        x: ctx.x,
        negrita: true,
      });
    this.y += alto;
    this.separacion = 0;
    this.margen(alto * 0.6);
    this.pendiente = 0;
  }

  private division(n: Nodo, ctx: Contexto): void {
    this.separa(interlinea(ctx.cuerpo), 0);
    this.bloques(n.hijos, { ...ctx, alineacion: 'J' });
    this.y += interlinea(ctx.cuerpo);
    this.pendiente = 0;
  }

  // ---------------------------------------------------------------- texto

  private parte(tramos: Tramo[], cuerpo: number, x: number): Renglon[] {
    const ancho = DERECHA - x;
    return parteRenglones(tramos, cuerpo, ancho, ancho, this.medir);
  }

  private parrafo(tramos: Tramo[], ctx: Contexto): void {
    this.renglones(this.parte(tramos, ctx.cuerpo, ctx.x), ctx);
  }

  // Pone los renglones y deja `y` en el alto del último, como TCPDF antes de cerrarlo.
  private renglones(renglones: Renglon[], ctx: Contexto): void {
    const alto = interlinea(ctx.cuerpo);
    renglones.forEach((r, i) => {
      if (i > 0) this.y += alto;
      this.exige(alto);
      this.y += this.renglon(
        r,
        ctx.x,
        DERECHA - ctx.x - RELLENO_TEXTO,
        this.y,
        ctx,
        this.hoja,
      );
    });
    this.separacion = 0;
    this.trasTabla = false;
    this.trasEspacio = false;
    this.pendiente = alto;
  }

  /** Dibuja un renglón y devuelve lo que se recorre hacia abajo por la negrita. */
  private renglon(
    r: Renglon,
    x: number,
    ancho: number,
    arriba: number,
    { cuerpo, alineacion, negrita }: Omit<Contexto, 'x'>,
    hoja: Hoja,
  ): number {
    const tramos = r.tramos.filter((t) => t.t !== '');
    if (!tramos.length) return 0;
    const conNegrita = tramos.some((t) => t.negrita);
    const y = arriba + base(cuerpo, conNegrita);
    let libre = ancho - r.ancho;
    const ultimo = tramos[tramos.length - 1];
    if (!r.sigue && /[ \u00A0]$/.test(ultimo.t))
      libre += this.medir(' ', ultimo.negrita, cuerpo);
    let extra = 0;
    let cursor = x;
    if (alineacion === 'C') cursor += libre / 2;
    else if (alineacion === 'R') cursor += libre;
    else if (alineacion === 'J' && r.sigue) {
      const espacios = tramos.reduce((s, t) => s + cuenta(t.t), 0);
      if (espacios) extra = libre / espacios;
    }
    for (const t of tramos) {
      hoja.textos.push({ x: cursor, y, cuerpo, extra, ...t });
      cursor += this.medir(t.t, t.negrita, cuerpo) + extra * cuenta(t.t);
    }
    // Al volver de la negrita a la letra normal, TCPDF deja lo que sigue un poco más abajo.
    const vuelve = conNegrita && !negrita && !(r.sigue && ultimo.negrita);
    return vuelve ? bajaNegrita(cuerpo) : 0;
  }

  // ---------------------------------------------------------------- apartados

  // "N. TÍTULO DEL APARTADO" y, debajo, "Folio: …".
  private apartado(li: Nodo): void {
    const alto = interlinea(10);
    const clase = li.attrs.class ?? '';
    const titulo = li.hijos.find((h) => h.tag === 'span');
    const folio = li.hijos.find((h) => h.tag === 'strong');
    if (!this.trasEspacio) this.exige(alto);
    if (this.separacion <= 0) this.y += alto;
    this.exige(alto);

    const texto = titulo
      ? tramosDe(titulo)
          .map((t) => t.t)
          .join('')
          .replace(/[ \u00A0]+/g, ' ')
          .trim()
      : '';
    const numero = `${++this.numero}.`;
    this.hoja.textos.push({
      x: NUMERO_DER - this.medir(numero, true, 10),
      y: this.y + base(10, true),
      t: numero,
      negrita: true,
      cuerpo: 10,
      extra: 0,
    });
    const sangria =
      clase === 's0' ? '' : clase.startsWith('s1') ? NBSP : `${NBSP} `;
    this.renglones(
      this.parte([{ t: sangria + texto, negrita: true }], 10, TEXTO_X),
      { cuerpo: 10, alineacion: 'J', x: TEXTO_X, negrita: true },
    );
    this.y += alto;
    this.exige(0);

    if (clase === 'resto' && this.cuerpoLista !== CUERPO_BASE) {
      // El </span> de más: el folio baja otro renglón, a 8 pt, y las tablas pasan a 7.7.
      this.trasIngresos = true;
      this.restoDeLista = true;
      this.exige(interlinea(this.cuerpoLista));
      this.y += interlinea(this.cuerpoLista);
      this.folio(folio, this.cuerpoLista);
      this.y += bajaNegrita(this.cuerpoLista);
      this.pendiente = 0;
      return;
    }
    this.folio(folio, 10);
    this.pendiente = interlinea(
      this.restoDeLista ? CUERPO_BASE : this.cuerpoLista,
    );
  }

  private folio(n: Nodo | undefined, cuerpo: number): void {
    if (!n) return;
    const tramos = [{ t: `${NBSP} `, negrita: true }, ...tramosDe(n)];
    this.renglones(this.parte(tramos, cuerpo, TEXTO_X), {
      cuerpo,
      alineacion: 'L',
      x: TEXTO_X,
      negrita: true,
    });
  }

  // ---------------------------------------------------------------- tablas

  private tabla(n: Nodo, ctx: Contexto): void {
    const cuerpo = this.cuerpoActual(ctx);
    const alto = interlinea(cuerpo);
    this.exige(this.pendiente);
    this.exige(alto);
    this.separacion = 0;
    const filas = this.filas(n, cuerpo, ctx);
    const puestas: FilaPuesta[] = [];
    filas.forEach((celdas, i) => {
      // La primera fila solo pide un renglón; las demás, el renglón y sus rellenos.
      this.exige(i === 0 ? alto : alto + 2 * RELLENO);
      puestas.push(this.fila(celdas, cuerpo));
      const previa = puestas[i - 1];
      // La última fila antes de un cambio de hoja se estira hasta el final de la hoja.
      if (previa && puestas[i].hojaIni > previa.hojaFin) previa.yFin = ABAJO;
    });
    this.bordes(puestas);
    this.pendiente = alto;
    this.trasTabla = true;
    this.trasEspacio = false;
  }

  private filas(n: Nodo, cuerpo: number, ctx: Contexto): Celda[][] {
    const izquierda = cuerpo === CUERPO_BASE ? 66.99 : 67.16;
    const completo = TABLA_DER - izquierda;
    const trs = n.hijos
      .flatMap((h) => (h.tag === 'tr' ? [h] : h.hijos))
      .filter((h) => h.tag === 'tr');
    const deFila = (tr: Nodo) =>
      tr.hijos.filter((h) => h.tag === 'td' || h.tag === 'th');
    const span = (c: Nodo) =>
      Math.max(parseInt(c.attrs.colspan ?? '1', 10) || 1, 1);
    // Las columnas son las de la primera fila; un colspan que se pasa (hay uno de 32 en la
    // plantilla) llega solo hasta la orilla.
    const columnas = Math.max(
      1,
      trs.length ? deFila(trs[0]).reduce((s, c) => s + span(c), 0) : 1,
    );
    // Cada celda con ancho propio deja ese ancho a su columna para las filas que siguen.
    const anchos = new Array<number>(columnas).fill(completo / columnas);
    return trs.map((tr) => {
      let col = 0;
      let x = izquierda;
      return deFila(tr).map((c) => {
        const cols = span(c);
        const pct = /^([\d.]+)%$/.exec(c.attrs.width ?? '');
        if (pct) {
          const w = (completo * parseFloat(pct[1])) / 100 / cols;
          for (let k = 0; k < cols; k++) anchos[col + k] = w;
        }
        let ancho = 0;
        for (let k = 0; k < cols; k++) ancho += anchos[col + k] ?? 0;
        col += cols;
        const celda: Celda = {
          tramos: tramosDe(c, c.tag === 'th'),
          x,
          ancho,
          negrita: c.tag === 'th',
          alineacion: alineacionDe(c) ?? ctx.alineacion,
          relleno: c.attrs.bgcolor ?? (c.tag === 'th' ? GRIS_TH : undefined),
        };
        if (this.restoDeLista && !alineacionDe(c)) celda.alineacion = 'L';
        x += ancho;
        return celda;
      });
    });
  }

  // Escribe una fila; si no cabe, cada celda sigue renglón por renglón en la hoja siguiente.
  private fila(celdas: Celda[], cuerpo: number): FilaPuesta {
    const alto = interlinea(cuerpo);
    const hojaIni = this.hojas.length - 1;
    const yIni = this.y;
    let hojaFin = hojaIni;
    let yFin = yIni + alto + 2 * RELLENO;
    for (const c of celdas) {
      let hoja = hojaIni;
      let y = yIni + RELLENO;
      const interior = c.ancho - 2 * RELLENO;
      const renglones = parteRenglones(
        c.tramos,
        cuerpo,
        interior,
        c.ancho - RELLENO,
        this.medir,
      );
      for (const r of renglones) {
        if (y + alto > ABAJO + 0.001) {
          hoja++;
          if (hoja === this.hojas.length) this.nuevaHoja();
          y = ARRIBA;
        }
        y += this.renglon(
          r,
          c.x + RELLENO,
          interior - RELLENO,
          y,
          { cuerpo, alineacion: c.alineacion, negrita: c.negrita },
          this.hojas[hoja],
        );
        y += alto;
      }
      y += RELLENO;
      if (hoja > hojaFin) {
        hojaFin = hoja;
        yFin = y;
      } else if (hoja === hojaFin) yFin = Math.max(yFin, y);
    }
    this.y = yFin;
    return { celdas, hojaIni, yIni, hojaFin, yFin };
  }

  private bordes(filas: FilaPuesta[]): void {
    if (!filas.length) return;
    const primera = filas[0];
    const ultima = filas[filas.length - 1];
    const marco = primera.celdas[primera.celdas.length - 1];
    const x = primera.celdas[0].x;
    // Marco de toda la tabla y, encima, las filas de la última a la primera.
    this.caja(
      { x, ancho: marco.x + marco.ancho - x },
      primera.hojaIni,
      primera.yIni,
      ultima.hojaFin,
      ultima.yFin,
    );
    for (const f of [...filas].reverse())
      for (const c of [...f.celdas].reverse())
        this.caja(c, f.hojaIni, f.yIni, f.hojaFin, f.yFin);
  }

  private caja(
    c: { x: number; ancho: number; relleno?: string },
    hojaIni: number,
    yIni: number,
    hojaFin: number,
    yFin: number,
  ): void {
    for (let h = hojaIni; h <= hojaFin; h++) {
      const y = h === hojaIni ? yIni : ARRIBA;
      this.hojas[h].cajas.push({
        x: c.x,
        y,
        ancho: c.ancho,
        alto: (h === hojaFin ? yFin : ABAJO) - y,
        relleno: c.relleno,
        lados: { arriba: h === hojaIni, abajo: h === hojaFin },
      });
    }
  }

  // Tabla sin bordes del final: "Fecha de entrega: …", a la derecha.
  private resumen(n: Nodo): void {
    const cuerpo = this.trasIngresos ? this.cuerpoLista : CUERPO_BASE;
    const alto = interlinea(cuerpo);
    const celda = n.hijos
      .flatMap((h) => (h.tag === 'tr' ? [h] : h.hijos))
      .flatMap((tr) => tr.hijos)
      .find((c) => c.tag === 'td');
    if (!celda) return;
    this.exige(alto);
    const [r] = this.parte(tramosDe(celda), cuerpo, 0);
    this.renglon(
      r,
      0,
      RESUMEN_DER,
      this.y,
      { cuerpo, alineacion: 'R' },
      this.hoja,
    );
    this.y += alto;
  }
}

// Al justificar también se estira el espacio duro.
const cuenta = (t: string): number => t.split(/[ \u00A0]/).length - 1;

function alineacionDe(c: Nodo): Alineacion | undefined {
  const v =
    c.attrs.align ??
    /text-align\s*:\s*(\w+)/i.exec(c.attrs.style ?? '')?.[1] ??
    '';
  const letras: Record<string, Alineacion> = {
    left: 'L',
    center: 'C',
    right: 'R',
    justify: 'J',
  };
  return letras[v.toLowerCase()];
}
