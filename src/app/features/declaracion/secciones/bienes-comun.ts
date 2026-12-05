import { CampoSeccion } from './tipos';

// Piezas compartidas por las secciones de bienes (inmuebles, vehículos, muebles e inversiones).

/** Aviso de datos no públicos de bienes (el texto cambia solo en el bien nombrado). */
export const avisoBienes = (bien: string): string =>
  `Todos los datos de ${bien} declarados a nombre de la pareja, dependientes económicos y / o terceros o que sean en copropiedad con el declarante no serán públicos.`;

/** Texto «Deberá proporcionar...» según el tipo de movimiento, a partir de «CADA UNO de ...». */
export const instruccionesBienes = (sujeto: string, pareja: string): Record<number, string> => {
  const final = `QUE SEAN PROPIEDAD DEL DECLARANTE, así como ${pareja} y / o dependientes económicos.`;
  const ingreso = `Deberá proporcionar la información de ${sujeto}, a la fecha DE INGRESO ${final}`;
  return {
    1: ingreso,
    2: ingreso,
    3: `Deberá proporcionar la información de ${sujeto}, DEL AÑO INMEDIATO ANTERIOR ${final}`,
    4: `Deberá proporcionar la información de ${sujeto}, a la fecha DE CONCLUSIÓN ${final}`,
    5: `Deberá proporcionar la información de ${sujeto}, a la fecha DE CONCLUSIÓN ${final}`,
  };
};

// Los ids son la posición en el catálogo del sistema viejo.
export const TIPO_PERSONA_FISICA = 1;
export const TIPO_PERSONA_MORAL = 2;
/** relacion_transmisores: «otro (especifique)». */
export const RELACION_OTRO = 20;
/** forma_adquisiciones sin pago: 3 donación, 4 herencia y 5 permuta no piden forma de pago, valor ni moneda. */
export const ADQUISICION_SIN_PAGO = [3, 4, 5];
/** titular_bienes: copropiedad con terceros. */
export const TITULAR_TERCERO = 6;
/** titular_inversiones: copropiedad con terceros. */
export const TITULARES_INVERSION_TERCERO = [3, 4, 6, 8, 10, 13, 15, 18, 19, 24];

export const PATRON_RFC_FISICA = /^[A-ZÑ&]{4}[0-9]{6}[A-Z0-9]{3}$/i;
export const PATRON_RFC_MORAL = /^[A-ZÑ&]{3}[0-9]{6}[A-Z0-9]{3}$/i;
export const PATRON_RFC_FISICA_10_13 = /^[A-ZÑ&]{4}[0-9]{6}[A-Z0-9]{0,3}$/i;
export const MSG_RFC_FISICA = 'El RFC de persona física debe tener 13 caracteres.';
export const MSG_RFC_MORAL = 'El RFC de persona moral debe tener 12 caracteres.';
export const MSG_RFC_10_13 = 'El RFC debe tener 10 o 13 caracteres.';

export const ETIQUETA_OBLIGATORIOS = 'Todos los campos marcados con * son obligatorios.';

/** Aclaraciones / Observaciones (dato no público, como el campo resaltado del sistema viejo). */
export const campoAclaraciones = (nombre: string): CampoSeccion => ({
  nombre,
  etiqueta: 'Aclaraciones / Observaciones:',
  tipo: 'textarea',
  ancho: 'completo',
  privado: true,
});
