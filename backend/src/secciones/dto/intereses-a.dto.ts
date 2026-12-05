import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

// Piezas comunes de los DTO de las secciones de intereses (bloque A).

/** Valores de catálogo que el formulario viejo trata de forma especial. */
export const SI = 1;
export const LUGAR_MEXICO = 1;
export const SECTOR_OTRO = 17;

/** RFC de persona moral (12) como en los formularios viejos. */
export const RFC_MORAL = /^[A-Z]{3}[0-9]{6}[A-Z0-9]{3}$/;
/** RFC de persona física: 4 letras, fecha y homoclave opcional (10 a 13). */
export const RFC_FISICA = /^[A-Z]{4}[0-9]{6}[A-Z0-9]{0,3}$/;
/** RFC de persona física o moral (clientes principales). */
export const RFC_CUALQUIERA = /^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$/;

export const MAXIMO_TEXTO = 255;
export const MAXIMO_OBSERVACIONES = 5000;

/** Entero (las columnas de monto del sistema viejo son integer, «sin centavos»). Vacío = null. */
export const Entero = (mensaje: string, minimo = 0, maximo = 2_000_000_000) =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) => {
      if (value === null || value === undefined || value === '') return null;
      if (typeof value === 'string') {
        const limpio = value.replace(/[,\s]/g, '');
        return limpio === '' ? null : Number(limpio);
      }
      return value;
    }),
    IsInt({ message: mensaje }),
    Min(minimo, { message: mensaje }),
    Max(maximo, { message: mensaje }),
  );
