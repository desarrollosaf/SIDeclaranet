// Reglas únicas de RFC, código postal del extranjero y datos de vehículo. El backend aplica las
// mismas (dto/validadores.ts). Aquí no distinguen mayúsculas porque el formulario valida antes de
// pasar el texto a mayúsculas.

/** RFC de persona física: 4 letras, 6 números de fecha y homoclave opcional (10 o 13). */
export const PATRON_RFC_FISICA = /^[A-ZÑ&]{4}\d{6}([A-Z\d]{3})?$/i;
/** RFC de persona moral: 3 letras, 6 números de fecha y homoclave (12). */
export const PATRON_RFC_MORAL = /^[A-ZÑ&]{3}\d{6}[A-Z\d]{3}$/i;
/** RFC de persona física o moral. */
export const PATRON_RFC_AMBOS = /^([A-ZÑ&]{4}\d{6}([A-Z\d]{3})?|[A-ZÑ&]{3}\d{6}[A-Z\d]{3})$/i;

export const MENSAJE_RFC_FISICA =
  'El RFC debe tener 10 o 13 caracteres: 4 letras, 6 números de la fecha y la homoclave (opcional).';
export const MENSAJE_RFC_MORAL =
  'El RFC de una empresa tiene 12 caracteres: 3 letras, 6 números de la fecha y 3 de homoclave.';
export const MENSAJE_RFC_AMBOS =
  'El RFC debe tener 10 o 13 caracteres (persona física) o 12 (persona moral): letras, 6 números de la fecha y homoclave.';

/** Código postal del extranjero: 3 a 10 letras o números, con espacio o guion en medio. */
export const PATRON_CP_EXTRANJERO = /^[A-Z0-9][A-Z0-9 -]{1,8}[A-Z0-9]$/i;
export const MAXIMO_CP_EXTRANJERO = 10;
export const MENSAJE_CP_EXTRANJERO =
  'El código postal del extranjero debe tener de 3 a 10 letras o números.';

/** Número de serie de un vehículo: hasta 17 letras o números. */
export const PATRON_NUM_SERIE_VEHICULO = /^[A-Z0-9]{1,17}$/i;
export const MENSAJE_NUM_SERIE_VEHICULO = 'El número de serie tiene hasta 17 letras o números.';

/** Año del vehículo: de 1900 al año siguiente al actual (se calcula al validar). */
export const rangoAnioVehiculo = () => {
  const min = 1900;
  const max = new Date().getFullYear() + 1;
  return { min, max, mensaje: `El año debe estar entre ${min} y ${max}.` };
};
