import { ConfigSeccion } from './tipos';
import {
  MENSAJE_RFC_AMBOS,
  MENSAJE_RFC_FISICA,
  MENSAJE_RFC_MORAL,
  PATRON_RFC_AMBOS,
  PATRON_RFC_FISICA,
  PATRON_RFC_MORAL,
} from './patrones';

// Clientes principales (Clientes/*). Solo si realiza actividad lucrativa (respuesta 1) se piden
// los demás datos.
const SI_LUCRATIVA = { campo: 'respuestasId', valores: [1] };

export const CLIENTES_PRINCIPALES: ConfigSeccion = {
  clave: 'clientes-principales',
  titulo: 'CLIENTES PRINCIPALES',
  subtitulo: 'Hasta los dos últimos años',
  instrucciones:
    'En caso de tener alguna empresa, negocio o actividad lucrativa, deberá señalar a sus clientes principales, siempre y cuando el beneficio o ganancia directa al declarante supere mensualmente 250 Unidades de Medida y Actualización (UMA), refiriéndose al valor diario de esta. Para 2024, el valor diario es de $108.57 (ciento ocho pesos 57/100 m.n.), por lo que deberá registrar los beneficios o ganancias directas al declarante, sí es igual o superior a $27,142.50 (veintisiete mil ciento cuarenta y dos pesos 50/100 m.n.).',
  aviso: 'Todos los datos de clientes de la pareja o dependientes económicos no serán públicos.',
  // Renglones «Agregar» / «Ninguno» de la lista (texto propio, sin «pulse»).
  leyendas: {
    agregar: 'Seleccione si desea adicionar información de clientes principales.',
    ninguno: 'Seleccione si no tiene clientes principales.',
    conRegistros:
      'Seleccione si desea agregar otro registro de clientes principales; de lo contrario, vaya al siguiente apartado.',
  },
  ayuda: [
    'En caso de tener alguna empresa, negocio o actividad lucrativa, deberá señalar a sus clientes principales, siempre y cuando el beneficio o ganancia directa al declarante supere mensualmente 250 Unidades de Medida y Actualización (UMA) refiriéndose al valor diario de esta. Para 2023, el valor diario es de $103.74 (ciento tres pesos 74/100 m.n.), por lo que deberá registrar los beneficios o ganancias directas al declarante, sí es igual o superior a $25,935.00 (veinticinco mil novecientos treinta y cinco pesos 00/100 m.n.).',
    'Realiza alguna actividad lucrativa independiente al empleo cargo o comisión. Seleccionar sí o no.',
    'Nombre de la empresa o servicio que proporciona. Señalar nombre o razón social completos de la empresa, o en su caso, el servicio que proporciona.',
    'RFC. Proporcionar los doce dígitos del registro federal de contribuyentes de la empresa.',
    'Tipo de cliente principal. Seleccionar si es persona física o persona moral.',
    'Señale el nombre o razón social del cliente principal. Indicar el nombre o razón social completos del cliente principal.',
    'RFC. En caso de personas físicas proporcionar los trece dígitos. En caso de personas morales establecer los doce dígitos del cliente principal.',
    'Sector productivo al que pertenece. Seleccionar alguno de la lista desplegable.',
    'Monto aproximado del beneficio o ganancia mensual que obtiene del cliente principal. Deberá señalar el monto neto sin centavos, de la ganancia que le genera el cliente principal.',
    'Lugar donde se ubica. Indicar si se encuentra en México, debiendo señalar entidad federativa o en el extranjero y el país donde se localiza.',
    'Titular de la actividad lucrativa. Señalar si es del declarante, pareja o dependiente económico.',
    'Aclaraciones / Observaciones. En este espacio podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
  columnas: [
    { campo: 'tipoRelacionesId', titulo: 'Titular' },
    { campo: 'nombreEmpresa', titulo: 'Nombre' },
    { campo: 'sectoresId', titulo: 'Sector' },
    { campo: 'montoBeneficio', titulo: 'Monto aproximado' },
  ],
  campos: [],
  grupos: [
    {
      titulo: 'Actividad lucrativa',
      campos: [
        {
          nombre: 'respuestasId',
          etiqueta:
            '¿Realiza alguna actividad lucrativa independiente al empleo, cargo o comisión? *',
          tipo: 'select',
          requerido: true,
          catalogo: 'respuestas',
        },
        {
          nombre: 'tipoRelacionesId',
          etiqueta: 'Titular de la actividad lucrativa: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'titulares',
          visibleSi: SI_LUCRATIVA,
        },
        {
          nombre: 'nombreEmpresa',
          etiqueta: 'Nombre de la empresa o servicio que proporciona: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Despacho contable',
          visibleSi: SI_LUCRATIVA,
        },
        {
          nombre: 'rfc',
          etiqueta: 'RFC: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 13,
          patron: PATRON_RFC_AMBOS,
          mensajePatron: MENSAJE_RFC_AMBOS,
          placeholder: 'GOLM850312AB1 o SIC150310QR5',
          visibleSi: SI_LUCRATIVA,
        },
      ],
    },
    {
      titulo: 'Cliente principal',
      campos: [
        {
          nombre: 'regimenFiscalId',
          etiqueta: 'Tipo de cliente principal: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'regimenes',
          visibleSi: SI_LUCRATIVA,
        },
        {
          nombre: 'nombreCliente',
          etiqueta: 'Nombre del cliente principal: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Nombre Apellido Apellido',
          visibleSi: [SI_LUCRATIVA, { campo: 'regimenFiscalId', valores: [1] }],
        },
        {
          nombre: 'rfcCliente',
          etiqueta: 'RFC: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 13,
          patron: PATRON_RFC_FISICA,
          mensajePatron: MENSAJE_RFC_FISICA,
          placeholder: 'GOLM850312AB1',
          visibleSi: [SI_LUCRATIVA, { campo: 'regimenFiscalId', valores: [1] }],
        },
        {
          nombre: 'nombreClienteMoral',
          etiqueta: 'Razón social del cliente principal: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Empresa Ejemplo, S.A. de C.V.',
          visibleSi: [SI_LUCRATIVA, { campo: 'regimenFiscalId', valores: [2] }],
        },
        {
          nombre: 'rfcClienteMoral',
          etiqueta: 'RFC: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 12,
          patron: PATRON_RFC_MORAL,
          mensajePatron: MENSAJE_RFC_MORAL,
          placeholder: 'SIC150310QR5',
          visibleSi: [SI_LUCRATIVA, { campo: 'regimenFiscalId', valores: [2] }],
        },
      ],
    },
    {
      titulo: 'Sector y monto',
      campos: [
        {
          nombre: 'sectoresId',
          etiqueta: 'Sector productivo al que pertenece: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'sectores',
          visibleSi: SI_LUCRATIVA,
        },
        {
          nombre: 'sectorEspecifique',
          etiqueta: 'Especifique: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Energético',
          visibleSi: [SI_LUCRATIVA, { campo: 'sectoresId', valores: [17] }],
        },
        {
          nombre: 'montoBeneficio',
          etiqueta: 'Monto aprox. del beneficio o ganancia mensual: *',
          tipo: 'numero',
          requerido: true,
          maxLength: 8,
          placeholder: '15000',
          visibleSi: SI_LUCRATIVA,
        },
      ],
    },
    {
      titulo: 'Ubicación',
      campos: [
        {
          nombre: 'lugarDondeResidesId',
          etiqueta: 'Lugar donde se ubica: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'lugares',
          visibleSi: SI_LUCRATIVA,
        },
        {
          nombre: 'entidadesId',
          etiqueta: 'Entidad federativa: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'entidades',
          visibleSi: [SI_LUCRATIVA, { campo: 'lugarDondeResidesId', valores: [1] }],
        },
        {
          nombre: 'pais',
          etiqueta: 'País donde se localiza: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'País Ejemplo',
          visibleSi: [SI_LUCRATIVA, { campo: 'lugarDondeResidesId', valores: [2] }],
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
          maxLength: 5000,
          ancho: 'completo',
          privado: true,
        },
      ],
    },
  ],
};
