// Archivo recibido con FileInterceptor (multer en memoria). Se tipa aquí para
// no depender de @types/multer.
export interface ArchivoSubido {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

// Límite duro de multer para cualquier subida; el máximo configurable
// (ARCHIVOS_MAX_MB) lo revisa cada servicio.
export const LIMITE_MULTER = 50 * 1024 * 1024;
