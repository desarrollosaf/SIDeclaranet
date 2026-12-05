import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsInt, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { TextoMayusculas } from './transformaciones';

// Reglas compartidas por los DTO de bienes (inmuebles, vehículos, muebles e inversiones).

// ids de catálogo que el sistema viejo usa en su JS condicional (el id es la posición en el catálogo).
export const TIPO_PERSONA_FISICA = 1;
export const TIPO_PERSONA_MORAL = 2;
/** relacion_transmisores.id "otro" (pide especificar). */
export const RELACION_OTRO = 20;
/** forma_adquisiciones.id sin pago: 3 donación, 4 herencia, 5 permuta (no piden forma de pago, valor ni moneda). */
export const ADQUISICION_SIN_PAGO: readonly number[] = [3, 4, 5];
/** titular_bienes.id "copropiedad con terceros" (pide los datos del tercero). */
export const TITULAR_TERCERO = 6;
/** titular_inversiones.id que piden los datos del tercero (copropiedad con terceros). */
export const TITULARES_INVERSION_TERCERO: readonly number[] = [
  3, 4, 6, 8, 10, 13, 15, 18, 19, 24,
];
/** lugares_ubicacion / lugar_donde_resides / ubicacion_inversion: 1 México, 2 extranjero. */
export const UBICACION_MEXICO = 1;
export const UBICACION_EXTRANJERO = 2;

// RFC de persona física (13), de persona moral (12) y de física con homoclave opcional (10 a 13).
export const RFC_FISICA = /^[A-ZÑ&]{4}\d{6}[A-Z\d]{3}$/;
export const RFC_MORAL = /^[A-ZÑ&]{3}\d{6}[A-Z\d]{3}$/;
export const RFC_FISICA_10_13 = /^[A-ZÑ&]{4}\d{6}[A-Z\d]{0,3}$/;

const MSG_RFC_FISICA = 'El RFC de persona física debe tener 13 caracteres';
const MSG_RFC_MORAL = 'El RFC de persona moral debe tener 12 caracteres';
const MSG_RFC_10_13 = 'El RFC debe tener 10 o 13 caracteres';

// Ninguno de estos decoradores trae Opcional: el campo lleva @Opcional() (opcional) o @RequeridoSi(...)
// (requerido según otro campo) delante; los dos juntos se anularían.

/** Texto libre en mayúsculas (vacío = null). */
export const TextoLibre = (max = 255) =>
  applyDecorators(TextoMayusculas(), IsString(), MaxLength(max));

/** RFC de persona física (13). */
export const RfcFisica = () =>
  applyDecorators(
    TextoMayusculas(),
    Matches(RFC_FISICA, { message: MSG_RFC_FISICA }),
  );

/** RFC de persona moral (12). */
export const RfcMoral = () =>
  applyDecorators(
    TextoMayusculas(),
    Matches(RFC_MORAL, { message: MSG_RFC_MORAL }),
  );

/** RFC de física con 10 o 13 caracteres. */
export const RfcFisica10o13 = () =>
  applyDecorators(
    TextoMayusculas(),
    Matches(RFC_FISICA_10_13, { message: MSG_RFC_10_13 }),
  );

/** Entero entre min y max (acepta texto numérico del formulario). */
export const Entero = (min: number, max: number, mensaje: string) =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      value === null || value === undefined || value === ''
        ? null
        : typeof value === 'string'
          ? Number(value)
          : value,
    ),
    IsInt({ message: mensaje }),
    Min(min, { message: mensaje }),
    Max(max, { message: mensaje }),
  );
