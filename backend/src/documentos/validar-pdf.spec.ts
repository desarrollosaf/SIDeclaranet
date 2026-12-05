import { BadRequestException } from '@nestjs/common';
import type { ArchivoSubido } from '../common/archivo-subido';
import { validarPdf } from './validar-pdf';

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
    expect(() => validarPdf(archivo('%PDF-1.7\n...'), 10)).not.toThrow();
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
