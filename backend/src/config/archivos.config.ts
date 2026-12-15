import { registerAs } from '@nestjs/config';
import { ARCHIVOS_MAX_MB_DEFECTO } from '../common/archivo-subido';

// Carpeta raíz de los archivos subidos (declaraciones fiscales y aclaraciones). En Docker
// es el volumen ./backend/uploads montado en /app/uploads. Tamaño máximo en MB.
export default registerAs('archivos', () => ({
  dir: process.env.ARCHIVOS_DIR || '/app/uploads',
  maxMb:
    parseInt(process.env.ARCHIVOS_MAX_MB ?? '', 10) || ARCHIVOS_MAX_MB_DEFECTO,
}));
