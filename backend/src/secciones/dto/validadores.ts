import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  Max,
  Min,
  ValidateIf,
  ValidationOptions,
  registerDecorator,
} from 'class-validator';

// Decoradores reutilizables para los DTO de sección (se combinan con TextoMayusculas, etc.).

// Reglas únicas de RFC y código postal del extranjero (el front usa las mismas, insensibles a
// mayúsculas, en secciones/patrones.ts). El texto ya llega en mayúsculas.
/** RFC de persona física: 4 letras, 6 dígitos de fecha y homoclave opcional (10 o 13). */
export const RFC_FISICA = /^[A-ZÑ&]{4}\d{6}([A-Z\d]{3})?$/;
/** RFC de persona moral: 3 letras, 6 dígitos de fecha y homoclave (12). */
export const RFC_MORAL = /^[A-ZÑ&]{3}\d{6}[A-Z\d]{3}$/;
/** RFC de persona física o moral. */
export const RFC_AMBOS =
  /^([A-ZÑ&]{4}\d{6}([A-Z\d]{3})?|[A-ZÑ&]{3}\d{6}[A-Z\d]{3})$/;
export const MENSAJE_RFC_FISICA =
  'El RFC debe tener 10 o 13 caracteres: 4 letras, 6 números de la fecha y la homoclave (opcional).';
export const MENSAJE_RFC_MORAL =
  'El RFC de una empresa tiene 12 caracteres: 3 letras, 6 números de la fecha y 3 de homoclave.';
export const MENSAJE_RFC_AMBOS =
  'El RFC debe tener 10 o 13 caracteres (persona física) o 12 (persona moral): letras, 6 números de la fecha y homoclave.';

/** Código postal del extranjero: 3 a 10 letras o números, con espacio o guion en medio. */
export const CP_EXTRANJERO = /^[A-Z0-9][A-Z0-9 -]{1,8}[A-Z0-9]$/;
export const MENSAJE_CP_EXTRANJERO =
  'El código postal del extranjero debe tener de 3 a 10 letras o números.';
export const MAXIMO_CP_EXTRANJERO = 10;

/** Número de serie de un vehículo: hasta 17 letras o números. */
export const NUM_SERIE_VEHICULO = /^[A-Z0-9]{1,17}$/;
export const MENSAJE_NUM_SERIE =
  'El número de serie tiene hasta 17 letras o números.';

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
/** Lo más que cabe en las columnas INTEGER donde se guardan los montos en pesos. */
export const PESOS_MAXIMOS = 2_147_483_647;
export const Moneda = (
  mensaje = 'El monto no es válido',
  maximo = MONEDA_MAXIMA,
) =>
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
    Max(maximo, { message: 'El monto es demasiado grande' }),
  );

/** Monto que se guarda en una columna INTEGER. */
export const MonedaEntera = (mensaje?: string) =>
  Moneda(mensaje, PESOS_MAXIMOS);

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
        validate: (valor: unknown) => esFechaIsoValida(valor),
      },
    });
  };
}
