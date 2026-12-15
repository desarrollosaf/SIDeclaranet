import { BadRequestException } from '@nestjs/common';
import type { ArchivoSubido } from '../common/archivo-subido';
import {
  MENSAJE_PDF_ACTIVO,
  MENSAJE_PDF_INCOMPLETO,
  validarPdf,
} from './validar-pdf';

const archivo = (
  contenido: string,
  size = contenido.length,
): ArchivoSubido => ({
  buffer: Buffer.from(contenido, 'latin1'),
  originalname: 'acuse.pdf',
  mimetype: 'application/pdf',
  size,
});

describe('validarPdf', () => {
  it('acepta un PDF real', () => {
    expect(() =>
      validarPdf(
        archivo('%PDF-1.7\n1 0 obj << /Type /Catalog >>\n%%EOF\n'),
        10,
      ),
    ).not.toThrow();
  });

  it('rechaza un PDF cortado (sin %%EOF) o vacío', () => {
    expect(() => validarPdf(archivo('%PDF-1.7\n1 0 obj'), 10)).toThrow(
      MENSAJE_PDF_INCOMPLETO,
    );
    expect(() => validarPdf(archivo(''), 10)).toThrow(BadRequestException);
  });

  it('rechaza PDFs con JavaScript, acciones de arranque o archivos incrustados', () => {
    for (const activo of [
      '/JavaScript (app.alert(1))',
      '/S /JS (x)',
      '/Launch << /F (cmd.exe) >>',
      '/EmbeddedFile',
    ]) {
      expect(() =>
        validarPdf(archivo(`%PDF-1.7\n<< ${activo} >>\n%%EOF`), 10),
      ).toThrow(MENSAJE_PDF_ACTIVO);
    }
    // «/JSON» o «/JSFoo» no son JavaScript.
    expect(() =>
      validarPdf(archivo('%PDF-1.7\n<< /JSON 1 >>\n%%EOF'), 10),
    ).not.toThrow();
  });

  it('rechaza lo que no empieza como PDF aunque diga .pdf', () => {
    expect(() => validarPdf(archivo('PK\u0003\u0004docx'), 10)).toThrow(
      BadRequestException,
    );
    expect(() => validarPdf(archivo('ÿØÿjpeg'), 10)).toThrow(
      'El archivo debe ser un PDF',
    );
  });

  it('rechaza archivos más grandes que el máximo', () => {
    expect(() => validarPdf(archivo('%PDF-1.7', 11 * 1024 * 1024), 10)).toThrow(
      'El archivo no debe pesar más de 10 MB',
    );
  });
});
