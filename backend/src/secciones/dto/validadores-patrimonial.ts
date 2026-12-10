import { Transform } from 'class-transformer';
import { ValidationOptions, registerDecorator } from 'class-validator';
import { FechaIso, esFechaIsoValida } from './validadores';

// Apoyos de los DTO del bloque patrimonial.

/** Fecha de hoy «AAAA-MM-DD» en la zona horaria de México. */
export function hoyIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mexico_City',
  }).format(new Date());
}

/** Año actual en la zona horaria de México. */
export const anioActual = (): number => Number(hoyIso().slice(0, 4));

/** Fecha ISO real que no es posterior a `limite()` (por omisión, hoy). */
export function FechaHasta(
  mensaje: string,
  limite: () => string = hoyIso,
  opciones?: ValidationOptions,
) {
  return (objeto: object, propiedad: string) => {
    FechaIso(mensaje)(objeto, propiedad);
    registerDecorator({
      name: 'fechaHasta',
      target: objeto.constructor,
      propertyName: propiedad,
      options: { message: mensaje, ...opciones },
      validator: {
        // Si no es una fecha ISO válida lo reporta FechaIso.
        validate: (valor: unknown) =>
          !esFechaIsoValida(valor) || (valor as string) <= limite(),
      },
    });
  };
}

/** Primer año admitido para un vehículo. */
export const ANIO_MINIMO_VEHICULO = 1900;
/** Último año admitido para un vehículo: el siguiente al actual (se calcula al validar). */
export const anioMaximoVehiculo = (): number => anioActual() + 1;
export const mensajeAnioVehiculo = (): string =>
  `El año debe estar entre ${ANIO_MINIMO_VEHICULO} y ${anioMaximoVehiculo()}.`;

/** Año del vehículo: entero de 1900 al año actual + 1 (acepta texto numérico). */
export function AnioVehiculo(opciones?: ValidationOptions) {
  return (objeto: object, propiedad: string) => {
    Transform(({ value }: { value: unknown }) =>
      value === '' || value == null ? null : Number(value),
    )(objeto, propiedad);
    registerDecorator({
      name: 'anioVehiculo',
      target: objeto.constructor,
      propertyName: propiedad,
      options: {
        message: () => mensajeAnioVehiculo(),
        ...opciones,
      },
      validator: {
        validate: (valor: unknown) =>
          Number.isInteger(valor) &&
          (valor as number) >= ANIO_MINIMO_VEHICULO &&
          (valor as number) <= anioMaximoVehiculo(),
      },
    });
  };
}

/** Convierte true/false, 1/0 y "1"/"0" a 1/0 (otros valores quedan igual para que falle IsIn). */
export const UnoOCero = () =>
  Transform(({ value }: { value: unknown }) => {
    if (value === true || value === 1 || value === '1') return 1;
    if (value === false || value === 0 || value === '0') return 0;
    return value;
  });

/** Suma de montos (null cuenta como 0) con 2 decimales. */
export function sumar(...montos: (number | null | undefined)[]): number {
  const total = montos.reduce<number>((a, m) => a + Number(m ?? 0), 0);
  return Math.round(total * 100) / 100;
}
