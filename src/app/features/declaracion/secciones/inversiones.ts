import {
  TIPO_PERSONA_FISICA,
  TIPO_PERSONA_MORAL,
  TITULARES_INVERSION_TERCERO,
  avisoBienes,
  campoAclaraciones,
  instruccionesBienes,
} from './bienes-comun';
import {
  MENSAJE_RFC_FISICA,
  MENSAJE_RFC_MORAL,
  PATRON_RFC_FISICA,
  PATRON_RFC_MORAL,
} from './patrones';
import { ConfigSeccion, SUBTITULO_PATRIMONIAL } from './tipos';

const BASE = instruccionesBienes(
  'CADA UNA de las inversiones, cuentas bancarias y otro tipo de valores',
  'las de su pareja',
);

export const INVERSIONES: ConfigSeccion = {
  clave: 'inversiones',
  titulo: 'Inversiones, cuentas bancarias y otro tipo de valores / activos',
  // Como el viejo: todo se resalta cuando el titular no es el declarante (1).
  privadoSi: { campo: 'titularInversionId', noVacio: true, distintoDe: [1] },
  subtituloPorTipo: SUBTITULO_PATRIMONIAL,
  aviso: avisoBienes('inversiones'),
  instruccionesPorTipo: BASE,
  // Renglones «Agregar» / «Ninguno» de la lista (texto propio, sin «pulse»).
  leyendas: {
    agregar:
      'Seleccione si desea registrar información de inversiones, cuentas bancarias u otro tipo de valores.',
    ninguno: 'Seleccione si no tiene inversiones, cuentas bancarias u otro tipo de valores.',
    conRegistros:
      'Seleccione si desea agregar otro registro de inversiones, cuentas bancarias u otro tipo de valores; de lo contrario, vaya al siguiente apartado.',
  },
  ayuda: [
    'El declarante reportará toda la información relacionada con sus inversiones, cuentas bancarias o algún otro tipo de valor que forme parte de sus activos.',
    'Tipo de inversión / activo. Elegir del catálogo la inversión, la cuenta o el valor a reportar, dependiendo la elección deberá señalar número de cuenta, número de contrato o número de póliza.',
    [
      'Bancaria. Seleccionar cualquiera de las siguientes opciones: cuenta de nómina, cuenta de ahorro, cuenta de cheques, cuenta maestra, cuenta eje y depósito a plazos.',
      'Fondos de inversión. Seleccionar cualquiera de las siguientes opciones: sociedades de inversión, inversiones financieras en el extranjero.',
      'Organizaciones privadas y / o mercantiles. Seleccionar cualquiera de las siguientes opciones: acciones o cajas de ahorro.',
      'Posesión de monedas y / o metales.Seleccionar cualquiera de las siguientes opciones: centenarios, divisas, moneda nacional, onzas troy y criptomonedas.',
      'Seguros. Seleccionar cualquiera de las siguientes opciones: seguro de separación individualizado, seguro de inversión y seguro de vida.',
      'Valores bursátiles. Seleccionar cualquiera de las siguientes opciones: acciones y derivados, aceptaciones bancarias, bonos gubernamentales, papel comercial.',
      'Afores y otros. Seleccionar cualquiera de las siguientes opciones: afores, fideicomisos, certificados de la tesorería y préstamos a favor de un tercero.',
    ],
    'Titular de la inversión, cuentas bancarias y otro tipo de valores / activos. Seleccionar alguna de las opciones del catálogo desplegable.',
    'Tercero. En caso de copropiedad con un tercero, seleccionar si es persona física o persona moral.',
    'Nombre del tercero. En caso de señalar copropiedad, escribir el nombre o nombres completos, así como apellidos completos sin abreviaturas y sin acentos ni signos especiales. Si se trata de persona moral deberá proporcionar la denominación o razón social de la institución tal y como se encuentra en el documento con el que se acredita la adquisición.',
    'RFC. En caso de personas físicas proporcionar los trece dígitos. En el caso de personas morales establecer los doce dígitos.',
    'Dónde se localiza la inversión. Indicar si se encuentra en México o en el extranjero, debiendo señalar el país donde se localiza.',
    'Institución o razón social. Señalar el nombre de la institución donde se encuentran registradas las inversiones cuentas o valores.',
    'RFC. Señalar los doce dígitos correspondientes. (Si aplica).',
    'Número de cuenta, contrato o póliza. Señalar el número de cuenta, contrato, póliza o cualquier dato que permita su identificación.',
    'Tipo de moneda. Deberá seleccionar la moneda relativa a la cuenta.',
    'Saldo a la fecha de ingreso. Es necesario capturar cantidades sin comas, sin puntos, sin centavos y sin ceros a la izquierda.',
    'Aclaraciones / Observaciones. En este espacio podrá realizar las aclaraciones u observaciones que consideren pertinentes respecto de algunos o algunos de los incisos de este apartado.',
  ],
  columnas: [
    { campo: 'tipoInversionId', titulo: 'Tipo de inversión / activo' },
    { campo: 'titularInversionId', titulo: 'Titular' },
    { campo: 'institucionRazonSocial', titulo: 'Institución o razón social' },
    { campo: 'saldoALaFecha', titulo: 'Monto original' },
  ],
  campos: [],
  grupos: [
    {
      titulo: 'Datos de la inversión',
      campos: [
        {
          nombre: 'tipoInversionId',
          etiqueta: 'Tipo de inversión / activo: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'tiposInversion',
        },
        {
          nombre: 'descripcionTipoInversionId',
          etiqueta: 'Fondo de inversión: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'descripcionesInversion',
          dependiente: { campo: 'tipoInversionId', catalogo: 'descripcionesInversion' },
        },
        {
          nombre: 'titularInversionId',
          etiqueta: 'Titular de la inversión: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'titulares',
        },
      ],
    },
    {
      // Copropiedad con terceros: datos del tercero (no públicos).
      visibleSi: { campo: 'titularInversionId', valores: TITULARES_INVERSION_TERCERO },
      titulo: 'Copropiedad con terceros',
      campos: [
        {
          nombre: 'tipoTerceroId',
          etiqueta: 'Tipo de tercero: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'tiposPersona',
          privado: true,
        },
        {
          nombre: 'nombreTerceroFisica',
          etiqueta: 'Nombre del tercero: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Nombre Apellido Apellido',
          privado: true,
          visibleSi: { campo: 'tipoTerceroId', valores: [TIPO_PERSONA_FISICA] },
        },
        {
          nombre: 'rfcTerceroFisica',
          etiqueta: 'RFC del tercero: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 13,
          placeholder: 'GOLM850312AB1',
          patron: PATRON_RFC_FISICA,
          mensajePatron: MENSAJE_RFC_FISICA,
          privado: true,
          visibleSi: { campo: 'tipoTerceroId', valores: [TIPO_PERSONA_FISICA] },
        },
        {
          nombre: 'nombreTerceroMoral',
          etiqueta: 'Razón social del tercero: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Empresa Ejemplo, S.A. de C.V.',
          privado: true,
          visibleSi: { campo: 'tipoTerceroId', valores: [TIPO_PERSONA_MORAL] },
        },
        {
          nombre: 'rfcTerceroMoral',
          etiqueta: 'RFC del tercero: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 12,
          placeholder: 'SIC150310QR5',
          patron: PATRON_RFC_MORAL,
          mensajePatron: MENSAJE_RFC_MORAL,
          privado: true,
          visibleSi: { campo: 'tipoTerceroId', valores: [TIPO_PERSONA_MORAL] },
        },
      ],
    },
    {
      titulo: 'Institución y ubicación',
      campos: [
        {
          nombre: 'ubicacionInversionId',
          etiqueta:
            '¿Dónde se localiza la inversión, cuenta bancaria y otro tipo de valores / activos? *',
          tipo: 'select',
          requerido: true,
          catalogo: 'ubicaciones',
        },
        {
          nombre: 'institucionRazonSocial',
          etiqueta: 'Institución o razón social: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Banco Ejemplo, S.A.',
        },
        {
          nombre: 'rfcTitular',
          etiqueta: 'RFC: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 15,
          placeholder: 'SIC150310QR5',
          patron: PATRON_RFC_MORAL,
          mensajePatron: MENSAJE_RFC_MORAL,
          visibleSi: { campo: 'ubicacionInversionId', valores: [1] },
        },
        {
          nombre: 'paisUbicacionCuentaId',
          etiqueta: 'País dónde se localiza: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'paises',
          visibleSi: { campo: 'ubicacionInversionId', valores: [2] },
        },
      ],
    },
    {
      titulo: 'Cuenta y saldo',
      campos: [
        {
          nombre: 'numeroCuentaPoliza',
          etiqueta: 'Número de cuenta, contrato o póliza: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 16,
          placeholder: '0123456789',
          patron: /^[0-9A-ZÁÉÍÓÚÜÑ\- ]+$/i,
          mensajePatron: 'Solo letras, números, espacios y guiones.',
        },
        {
          nombre: 'tipoMonedaId',
          etiqueta: 'Tipo de moneda: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'monedas',
        },
        {
          nombre: 'saldoALaFecha',
          etiqueta: 'Saldo a la fecha de conclusión: *',
          // Como el viejo: el nombre del saldo cambia según el tipo de movimiento.
          etiquetaPorTipo: {
            1: 'Saldo a la fecha de ingreso: *',
            2: 'Saldo a la fecha de ingreso: *',
            3: 'Saldo al 31 de diciembre del año anterior: *',
          },
          tipo: 'moneda',
          requerido: true,
        },
      ],
    },
    {
      titulo: 'Aclaraciones u observaciones',
      campos: [campoAclaraciones('aclaracionesObservaciones')],
    },
  ],
};
