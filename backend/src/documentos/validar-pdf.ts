import { BadRequestException } from '@nestjs/common';
import type { ArchivoSubido } from '../common/archivo-subido';

export const MENSAJE_NO_ES_PDF = 'El archivo debe ser un PDF';
export const MENSAJE_PDF_INCOMPLETO =
  'El PDF está dañado o incompleto; vuelve a generarlo y súbelo de nuevo';
export const MENSAJE_PDF_ACTIVO =
  'El PDF trae código, acciones automáticas o archivos incrustados; sube el acuse tal como lo genera el SAT';

// Contenido que un acuse no necesita y que puede ejecutar algo al abrirlo.
const CONTENIDO_ACTIVO =
  /\/(JavaScript|JS|Launch|EmbeddedFile|RichMedia|XFA|SubmitForm|ImportData)(?![A-Za-z0-9])/;

/**
 * Estándar de archivos subidos (acuse fiscal y aclaraciones): solo PDF de verdad (por su
 * contenido, no por la extensión ni el tipo que manda el navegador), completo, sin contenido
 * activo y sin rebasar el tamaño máximo (ARCHIVOS_MAX_MB).
 */
export function validarPdf(archivo: ArchivoSubido, maxMb: number): void {
  if (archivo.size === 0 || archivo.buffer.length === 0) {
    throw new BadRequestException(MENSAJE_NO_ES_PDF);
  }
  if (archivo.size > maxMb * 1024 * 1024) {
    throw new BadRequestException(
      `El archivo no debe pesar más de ${maxMb} MB`,
    );
  }
  if (archivo.buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw new BadRequestException(MENSAJE_NO_ES_PDF);
  }
  // Un PDF termina en %%EOF (se tolera basura al final, como hacen los visores).
  const cola = archivo.buffer
    .subarray(Math.max(0, archivo.buffer.length - 2048))
    .toString('latin1');
  if (!cola.includes('%%EOF')) {
    throw new BadRequestException(MENSAJE_PDF_INCOMPLETO);
  }
  if (CONTENIDO_ACTIVO.test(archivo.buffer.toString('latin1'))) {
    throw new BadRequestException(MENSAJE_PDF_ACTIVO);
  }
}
