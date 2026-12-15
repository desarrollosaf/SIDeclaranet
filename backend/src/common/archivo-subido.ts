// Archivo recibido con FileInterceptor (multer en memoria). Se tipa aquí para
// no depender de @types/multer.
export interface ArchivoSubido {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

// Límite de multer: corta la subida en cuanto rebasa ARCHIVOS_MAX_MB (responde 413, «El
// contenido enviado es demasiado grande») sin cargar en memoria archivos más grandes.
// La pantalla ya lo impide antes de subir; validarPdf revisa el resto.
export const ARCHIVOS_MAX_MB_DEFECTO = 5;
export const LIMITE_MULTER =
  (parseInt(process.env.ARCHIVOS_MAX_MB ?? '', 10) || ARCHIVOS_MAX_MB_DEFECTO) *
  1024 *
  1024;
