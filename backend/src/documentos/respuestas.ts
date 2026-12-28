import { StreamableFile } from '@nestjs/common';
import * as path from 'path';

const CONTENT_TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.tif': 'image/tiff',
  '.tiff': 'image/tiff',
  // Acuses del sistema anterior (no todos eran PDF). Nunca HTML ni SVG.
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.doc': 'application/msword',
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export function contentTypeDe(nombre: string): string {
  return (
    CONTENT_TYPES[path.extname(nombre).toLowerCase()] ??
    'application/octet-stream'
  );
}

/** Valor del encabezado Content-Disposition con filename y filename* (UTF-8). */
export function dispositionDe(
  nombre: string,
  tipo: 'attachment' | 'inline',
): string {
  const respaldo = nombre.replace(/[^\x20-\x7e]|["\\]/g, '_');
  return `${tipo}; filename="${respaldo}"; filename*=UTF-8''${encodeURIComponent(nombre)}`;
}

/** PDF listo para devolver desde un controlador (inline por omisión). */
export function respuestaPdf(
  buffer: Buffer,
  nombre: string,
  inline = true,
): StreamableFile {
  return new StreamableFile(buffer, {
    type: 'application/pdf',
    disposition: dispositionDe(nombre, inline ? 'inline' : 'attachment'),
    length: buffer.length,
  });
}
