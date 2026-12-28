import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import {
  CajaHoja,
  Hoja,
  maquetar,
  PAGINA,
  TextoHoja,
} from './motor-pdf-maqueta';
import { Medidor } from './motor-pdf-texto';

const mm = (v: number): number => (v * 72) / 25.4;

// Imagen del encabezado: x=16 mm, y=10 mm, 270 mm de ancho, en cada hoja.
const ENCABEZADO = { x: mm(16), y: mm(10), ancho: mm(270) };
const PIE = { x: 762.67, y: 569.75, cuerpo: 8 };
const TRAZO = 1;

// Lo que se usa de pdfkit para escribir texto sin su ajuste entre letras (kerning), que el
// PDF anterior no tenía y que cambiaría el ancho de los renglones.
interface DocumentoInterno {
  _font: { id: string; ref(): unknown };
  page: { fonts: Record<string, unknown> };
  addContent(contenido: string): void;
}

/**
 * Motor de PDF de la declaración con pdfkit (sin navegador). Acomoda el HTML de
 * `generarHtml` con las reglas del PDF del Declaranet anterior (ver motor-pdf-maqueta) y lo
 * dibuja con la misma Helvetica sin incrustar. El motor activo se elige en
 * GeneradorPdfService según PDF_MOTOR.
 */
@Injectable()
export class MotorPdfService {
  private medidor: Medidor | null = null;

  /**
   * Genera el PDF a partir del HTML de `generarHtml`. `imagenEncabezado` es el data URI de
   * la imagen que va arriba de cada hoja (la de intereses es distinta).
   */
  async generar(html: string, imagenEncabezado?: string): Promise<Buffer> {
    const hojas = maquetar(html, this.obtenerMedidor());
    return this.dibujar(hojas, imagenEncabezado);
  }

  // Suma de anchos por letra; se guardan porque se consultan miles de veces por documento.
  private obtenerMedidor(): Medidor {
    if (this.medidor) return this.medidor;
    const doc = new PDFDocument({ autoFirstPage: false });
    const anchos = {
      r: new Map<string, number>(),
      b: new Map<string, number>(),
    };
    const letra = (c: string, negrita: boolean): number => {
      const tabla = negrita ? anchos.b : anchos.r;
      let ancho = tabla.get(c);
      if (ancho === undefined) {
        ancho = doc
          .font(negrita ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(1)
          .widthOfString(c);
        tabla.set(c, ancho);
      }
      return ancho;
    };
    this.medidor = (t, negrita, cuerpo) => {
      let suma = 0;
      for (const c of t) suma += letra(c, negrita);
      return suma * cuerpo;
    };
    return this.medidor;
  }

  private dibujar(hojas: Hoja[], imagen?: string): Promise<Buffer> {
    const doc = new PDFDocument({
      size: [PAGINA.ancho, PAGINA.alto],
      margin: 0,
      autoFirstPage: false,
    });
    const partes: Buffer[] = [];
    const listo = new Promise<Buffer>((resolver, rechazar) => {
      doc.on('data', (c: Buffer) => partes.push(c));
      doc.on('end', () => resolver(Buffer.concat(partes)));
      doc.on('error', rechazar);
    });
    hojas.forEach((hoja, i) => {
      doc.addPage();
      // La misma cadena en cada hoja: pdfkit incrusta la imagen una sola vez.
      if (imagen)
        doc.image(imagen, ENCABEZADO.x, ENCABEZADO.y, {
          width: ENCABEZADO.ancho,
        });
      doc.lineWidth(TRAZO).lineCap('square').strokeColor('#000');
      hoja.cajas.forEach((c) => this.caja(doc, c));
      hoja.lineas.forEach((l) =>
        doc.moveTo(l.x1, l.y).lineTo(l.x2, l.y).stroke(),
      );
      doc.fillColor('#000');
      hoja.textos.forEach((t) => this.texto(doc, t));
      this.texto(doc, {
        ...PIE,
        t: `Página ${i + 1}/${hojas.length}`,
        negrita: false,
        extra: 0,
      });
    });
    doc.end();
    return listo;
  }

  private caja(doc: PDFKit.PDFDocument, c: CajaHoja): void {
    if (c.relleno) doc.rect(c.x, c.y, c.ancho, c.alto).fill(c.relleno);
    if (c.lados.arriba && c.lados.abajo) {
      doc.rect(c.x, c.y, c.ancho, c.alto).stroke();
      return;
    }
    const derecha = c.x + c.ancho;
    const abajo = c.y + c.alto;
    doc.moveTo(c.x, c.y).lineTo(c.x, abajo);
    doc.moveTo(derecha, c.y).lineTo(derecha, abajo);
    if (c.lados.arriba) doc.moveTo(c.x, c.y).lineTo(derecha, c.y);
    if (c.lados.abajo) doc.moveTo(c.x, abajo).lineTo(derecha, abajo);
    doc.stroke();
  }

  private texto(doc: PDFKit.PDFDocument, t: TextoHoja): void {
    doc.font(t.negrita ? 'Helvetica-Bold' : 'Helvetica');
    const interno = doc as unknown as DocumentoInterno;
    const { id } = interno._font;
    interno.page.fonts[id] ??= interno._font.ref();
    const n = (v: number) => v.toFixed(3);
    // pdfkit trabaja con `y` hacia abajo; el texto se voltea para que salga derecho.
    interno.addContent(
      `BT /${id} ${t.cuerpo} Tf ${n(t.extra)} Tw 1 0 0 -1 ${n(t.x)} ${n(t.y)} Tm <${aHex(t.t)}> Tj ET`,
    );
  }
}

const ESPECIALES: Record<string, number> = Object.fromEntries(
  [...'€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ']
    .map((c, i) => [c, 0x80 + i] as const)
    .filter(([c]) => c !== '\0'),
);

// Texto en cp1252 (WinAnsiEncoding), en hexadecimal. El espacio duro va como espacio normal,
// para que se estire igual que los demás al justificar.
function aHex(t: string): string {
  let hex = '';
  for (const c of t.replace(/\u00A0/g, ' ')) {
    const n = ESPECIALES[c] ?? c.charCodeAt(0);
    hex += (n < 256 ? n : 0x3f).toString(16).padStart(2, '0');
  }
  return hex;
}
