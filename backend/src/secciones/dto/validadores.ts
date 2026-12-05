import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  Max,
  Min,
  ValidateIf,
  ValidationArguments,
  ValidationOptions,
  registerDecorator,
} from 'class-validator';

// Decoradores reutilizables para los DTO de sección (se combinan con TextoMayusculas, etc.).

const vacio = (v: unknown) => v === null || v === undefined || v === '';

/**
 * Campo obligatorio solo si `condicion(objeto)` es verdadera; si no, es opcional (null/vacío se
 * acepta y se saltan los demás validadores). No lo combines con @IsOptional.
 * Ej.: @RequeridoSi((o) => o.motivoId === 4, 'Especifique el motivo')
 */
export const RequeridoSi = <T = Record<string, unknown>>(
  condicion: (objeto: T) => boolean,
  mensaje: string,
) =>
  applyDecorators(
    ValidateIf((o: T, valor: unknown) => condicion(o) || !vacio(valor)),
    IsNotEmpty({ message: mensaje }),
  );

/** Opcional: vacío o ausente se acepta y se salta el resto de validadores del campo. */
export const Opcional = () =>
  ValidateIf((_o: unknown, valor: unknown) => !vacio(valor));

/** Monto en pesos: número ≥ 0 con máximo 2 decimales (acepta "1,234.50" y lo pasa a número). */
export const MONEDA_MAXIMA = 999_999_999_999.99;
export const Moneda = (mensaje = 'El monto no es válido') =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) => {
      if (vacio(value)) return null;
      if (typeof value === 'string') {
        const limpio = value.replace(/[,\s]/g, '');
        return limpio === '' ? null : Number(limpio);
      }
      return value;
    }),
    IsNumber({ maxDecimalPlaces: 2, allowNaN: false }, { message: mensaje }),
    Min(0, { message: 'El monto no puede ser negativo' }),
    Max(MONEDA_MAXIMA, { message: 'El monto es demasiado grande' }),
  );

/** Id de catálogo: entero positivo. La existencia se comprueba en el manejador (exigirEnCatalogo). */
export const IdCatalogo = (mensaje: string) =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      vacio(value) ? null : typeof value === 'string' ? Number(value) : value,
    ),
    IsInt({ message: mensaje }),
    Min(1, { message: mensaje }),
  );

/** true si la cadena es una fecha real «AAAA-MM-DD». */
export function esFechaIsoValida(valor: unknown): boolean {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }
  const [a, m, d] = valor.split('-').map(Number);
  const fecha = new Date(Date.UTC(a, m - 1, d));
  return (
    fecha.getUTCFullYear() === a &&
    fecha.getUTCMonth() === m - 1 &&
    fecha.getUTCDate() === d
  );
}

/** Fecha ISO «AAAA-MM-DD» real (no acepta 2026-02-30). Vacío se normaliza a null. */
export function FechaIso(
  mensaje = 'La fecha no es válida',
  opciones?: ValidationOptions,
) {
  return (objeto: object, propiedad: string) => {
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.trim() || null : value,
    )(objeto, propiedad);
    registerDecorator({
      name: 'fechaIso',
      target: objeto.constructor,
      propertyName: propiedad,
      options: { message: mensaje, ...opciones },
      validator: {
        validate: (valor: unknown, _args: ValidationArguments) =>
          esFechaIsoValida(valor),
      },
    });
  };
}
