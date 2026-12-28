import { inflateSync } from 'zlib';
import { MotorPdfService } from './motor-pdf.service';
import { PlantillasService } from './plantillas.service';

const documento = (cuerpo: string) =>
  `<html><head></head><body>${cuerpo}</body></html>`;

// Texto de cada hoja: los flujos del PDF se descomprimen y se lee lo escrito con Tj.
function hojas(pdf: Buffer): string[] {
  const crudo = pdf.toString('latin1');
  return [...crudo.matchAll(/stream\n([\s\S]*?)\nendstream/g)].flatMap((m) => {
    let flujo: string;
    try {
      flujo = inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1');
    } catch {
      return [];
    }
    const textos = [...flujo.matchAll(/<([0-9a-f]*)> Tj/g)].map((t) =>
      new TextDecoder('windows-1252').decode(Buffer.from(t[1], 'hex')),
    );
    return textos.length ? [textos.join('|')] : [];
  });
}

describe('MotorPdfService', () => {
  const motor = new MotorPdfService();
  const plantillas = new PlantillasService();

  it('escribe bien acentos, comillas, apóstrofos y signos, y el pie de página', async () => {
    const pdf = await motor.generar(
      documento(
        '<table><tr><td>O&#039;CONNOR NUÑEZ &quot;X&quot; &amp; &lt;Y&gt; “á” – €</td></tr></table>',
      ),
    );
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    const [hoja] = hojas(pdf);
    expect(hoja).toContain(`O'CONNOR NUÑEZ "X" & <Y> “á” – €`);
    expect(hoja).toContain('Página 1/1');
  });

  it('incrusta la imagen de encabezado una sola vez aunque haya varias hojas', async () => {
    const largo = Array.from({ length: 4000 }, (_, i) => `p${i}`).join(' ');
    const imagenes = async (nombre: string) => {
      const pdf = await motor.generar(
        documento(`<table><tr><td>${largo}</td></tr></table>`),
        plantillas.imagenBase64(nombre),
      );
      expect(hojas(pdf).length).toBeGreaterThan(1);
      return {
        total: pdf.toString('latin1').match(/\/Subtype \/Image/g)?.length,
        incluye: (otra: string) =>
          pdf.includes(
            Buffer.from(plantillas.imagenBase64(otra).split(',')[1], 'base64'),
          ),
      };
    };
    const intereses = await imagenes('encabezadoInteresesD.jpg');
    expect(intereses.total).toBe(1);
    expect(intereses.incluye('encabezadoInteresesD.jpg')).toBe(true);
    expect(intereses.incluye('encabezado.jpg')).toBe(false);
  });
});
