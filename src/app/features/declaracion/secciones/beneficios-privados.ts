import { ConfigSeccion } from './tipos';
import {
  MENSAJE_RFC_FISICA,
  MENSAJE_RFC_MORAL,
  PATRON_RFC_FISICA,
  PATRON_RFC_MORAL,
} from './patrones';

// Beneficios privados (beneficiosPrivados/*): intereses, múltiple.
export const BENEFICIOS_PRIVADOS: ConfigSeccion = {
  clave: 'beneficios-privados',
  titulo: 'Beneficios privados',
  subtitulo: 'Hasta los dos últimos años',
  instrucciones:
    'Es la contribución monetaria o en especie que otorga una persona física o moral con recursos privados, al declarante, pareja y/o dependientes económicos. Deberá señalar la información de CADA BENEFICIO PRIVADO recibido por el declarante, pareja y/o dependientes económicos.',
  // Renglones «Agregar» / «Ninguno» de la lista (texto propio, sin «pulse»).
  leyendas: {
    agregar: 'Seleccione si desea adicionar información de beneficios privados.',
    ninguno: 'Seleccione si no recibe beneficios privados.',
    conRegistros:
      'Seleccione si desea agregar otro registro de beneficios privados; de lo contrario, vaya al siguiente apartado.',
  },
  ayuda: [
    'Es la contribución monetaria o en especie que otorga una persona física o moral con recursos privados, al declarante, pareja y/o dependientes económicos. Deberá señalar la información de CADA BENEFICIO PRIVADO recibido por el declarante, pareja y/o dependientes económicos.',
    'Tipo de beneficio. Seleccionar del listado el tipo de beneficio sorteo, concurso, donación u otro (especifique).',
    'Beneficiario. Son las personas que reciben el apoyo o beneficio privado. De las opciones del catálogo indicar quién o quiénes son los beneficiarios, señalar las veces que sean necesarias.',
    'Otorgante. Seleccionar si es persona física o moral.',
    'Nombre o razón social del otorgante. Proporcionar el nombre o razón social completos de quien otorga el beneficio.',
    'RFC. En caso de personas físicas proporcionar los trece dígitos. En caso de personas morales establecer los doce dígitos del otorgante del beneficio.',
    'Forma de recepción del beneficio. Señalar si el apoyo recibido es monetario o en especie.',
    'Especifique el beneficio. En caso de haber seleccionado en especie deberá describir en que consiste el beneficio.',
    'Monto mensual aproximado del beneficio. Es necesario capturar cantidades sin comas, sin puntos, sin centavos y sin ceros a la izquierda.',
    'Tipo de moneda. En caso de haber seleccionado monetario, deberá seleccionar el tipo de moneda en que se recibe el beneficio.',
    'Sector productivo al que pertenece. Seleccionar alguno de la lista desplegable.',
    'Aclaraciones / Observaciones. En este espacio podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
  columnas: [
    { campo: 'tipoBeneficioId', titulo: 'Tipo de beneficio' },
    { campo: 'beneficiarioId', titulo: 'Beneficiario' },
    { campo: 'sectorId', titulo: 'Sector' },
    { campo: 'nombreOtorganteLista', titulo: 'Nombre del otorgante' },
    { campo: 'formaRecepcionId', titulo: 'Forma de recepción' },
  ],
  campos: [],
  grupos: [
    {
      titulo: 'Beneficio y beneficiario',
      campos: [
        {
          nombre: 'tipoBeneficioId',
          etiqueta: 'Tipo de beneficio: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'tiposBeneficio',
        },
        {
          nombre: 'tipoBeneficio',
          etiqueta: 'Especifique: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Beca',
          // tipo_beneficios 4 = otro.
          visibleSi: { campo: 'tipoBeneficioId', valores: [4] },
        },
        {
          nombre: 'beneficiarioId',
          etiqueta: 'Beneficiario: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'beneficiarios',
        },
        {
          nombre: 'beneficiario',
          etiqueta: 'Especifique: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Sobrino',
          // beneficiarios_programas 18 = otro.
          visibleSi: { campo: 'beneficiarioId', valores: [18] },
        },
      ],
    },
    {
      titulo: 'Otorgante',
      campos: [
        {
          nombre: 'sectorId',
          etiqueta: 'Sector productivo al que pertenece: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'sectores',
        },
        {
          nombre: 'sector',
          etiqueta: 'Especifique: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Energético',
          // sectores 17 = otro.
          visibleSi: { campo: 'sectorId', valores: [17] },
        },
        {
          nombre: 'otorganteId',
          etiqueta: 'Otorgante: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'otorgantes',
        },
        // Persona física (otorgante 1).
        {
          nombre: 'nombreOtorgante',
          etiqueta: 'Nombre del otorgante: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Nombre Apellido Apellido',
          privado: true,
          visibleSi: { campo: 'otorganteId', valores: [1] },
        },
        {
          nombre: 'rfcOtorgante',
          etiqueta: 'RFC: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 13,
          patron: PATRON_RFC_FISICA,
          mensajePatron: MENSAJE_RFC_FISICA,
          placeholder: 'GOLM850312AB1',
          privado: true,
          visibleSi: { campo: 'otorganteId', valores: [1] },
        },
        // Persona moral (otorgante 2).
        {
          nombre: 'razonSocialOtorgante',
          etiqueta: 'Razón social del otorgante: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Empresa Ejemplo, S.A. de C.V.',
          visibleSi: { campo: 'otorganteId', valores: [2] },
        },
        {
          nombre: 'rfcOtorganteM',
          etiqueta: 'RFC: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 12,
          patron: PATRON_RFC_MORAL,
          mensajePatron: MENSAJE_RFC_MORAL,
          placeholder: 'SIC150310QR5',
          visibleSi: { campo: 'otorganteId', valores: [2] },
        },
      ],
    },
    {
      titulo: 'Beneficio recibido',
      campos: [
        {
          nombre: 'formaRecepcionId',
          etiqueta: 'Forma de recepción del beneficio: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'formasRecepcion',
        },
        // Monetario (1): moneda y monto. En especie (2): descripción del beneficio.
        {
          nombre: 'tipoMonedasId',
          etiqueta: 'Tipo de moneda: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'monedas',
          visibleSi: { campo: 'formaRecepcionId', valores: [1] },
        },
        {
          nombre: 'especie',
          etiqueta: 'Especifique el beneficio: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Uso de un vehículo',
          visibleSi: { campo: 'formaRecepcionId', valores: [2] },
        },
        {
          nombre: 'montoMensual',
          etiqueta: 'Monto mensual aprox. del beneficio: *',
          tipo: 'numero',
          requerido: true,
          maxLength: 9,
          patron: '^[0-9]{1,9}$',
          mensajePatron: 'Solo números enteros, sin comas ni centavos (hasta 9 dígitos)',
          placeholder: '15000',
          visibleSi: { campo: 'formaRecepcionId', valores: [1] },
        },
      ],
    },
    {
      titulo: 'Aclaraciones u observaciones',
      campos: [
        {
          nombre: 'aclaraciones',
          etiqueta: 'Aclaraciones / Observaciones:',
          tipo: 'textarea',
          maxLength: 1000,
          ancho: 'completo',
          privado: true,
        },
      ],
    },
  ],
};
