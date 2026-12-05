import { BadRequestException } from '@nestjs/common';
import type { ArchivoSubido } from '../common/archivo-subido';

export const MENSAJE_NO_ES_PDF = 'El archivo debe ser un PDF';

/**
 * Valida que lo subido sea un PDF de verdad (por su contenido, no por la extensión
 * ni el tipo que manda el navegador) y que no rebase el tamaño máximo.
 */
export function validarPdf(archivo: ArchivoSubido, maxMb: number): void {
  if (archivo.size > maxMb * 1024 * 1024) {
    throw new BadRequestException(
      `El archivo no debe pesar más de ${maxMb} MB`,
    );
  }
  if (archivo.buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw new BadRequestException(MENSAJE_NO_ES_PDF);
  }
}
