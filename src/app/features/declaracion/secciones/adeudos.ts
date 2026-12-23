import { ConfigSeccion, SUBTITULO_PATRIMONIAL } from './tipos';
import { MENSAJE_RFC_AMBOS, PATRON_RFC_AMBOS } from './patrones';

// titular_inversiones.id en copropiedad con terceros: piden codeudor (la misma lista del viejo).
const TITULARES_CON_CODEUDOR = [3, 4, 6, 8, 10, 13, 15, 18, 19, 24];

const INSTRUCCION = (cuando: string) =>
  `Deberá proporcionar la información de CADA UNO de los adeudos o pasivos, ${cuando}, QUE SEAN PROPIEDAD DEL DECLARANTE, así como los de su pareja y/o dependientes económicos.`;

export const ADEUDOS: ConfigSeccion = {
  clave: 'adeudos',
  titulo: 'Adeudos / Pasivos',
  // Como el viejo: todo se resalta cuando el titular no es el declarante (1).
  privadoSi: { campo: 'titularAdeudoId', noVacio: true, distintoDe: [1] },
  subtituloPorTipo: SUBTITULO_PATRIMONIAL,
  instruccionesPorTipo: {
    1: INSTRUCCION('a la fecha DE INGRESO'),
    2: INSTRUCCION('a la fecha DE INGRESO'),
    3: INSTRUCCION('DEL AÑO INMEDIATO ANTERIOR'),
    4: INSTRUCCION('a la fecha DE CONCLUSIÓN'),
    5: INSTRUCCION('a la fecha DE CONCLUSIÓN'),
  },
  aviso:
    'Todos los datos de los adeudos/pasivos a nombre de la pareja, dependientes económicos y/o terceros o que sean en copropiedad con el declarante no serán públicos.',
  // Renglones «Agregar» / «Ninguno» de la lista (texto propio, sin «pulse»).
  leyendas: {
    agregar: 'Seleccione si desea registrar información de adeudos o pasivos.',
    ninguno: 'Seleccione si no tiene adeudos.',
    conRegistros:
      'Seleccione si desea agregar otro registro de adeudos o pasivos; de lo contrario, vaya al siguiente apartado.',
  },
  ayuda: [
    'Titular del adeudo. Seleccionar alguna de las opciones del catálogo desplegable. En caso de señalar codeudor deberá indicar el nombre del tercero o terceros.',
    'Tercero. En caso de ser codeudor con un tercero, seleccionar si es persona física o persona moral.',
    'Nombre del tercero. En caso de señalar codeudor, escribir el nombre, así como apellidos completos sin abreviaturas y sin acentos ni signos especiales. Si se trata de persona moral deberá proporcionar la denominación o razón social de la institución tal y como se encuentra en el documento con el que se acredita la adquisición.',
    'RFC. En caso de personas físicas proporcionar los trece dígitos. En caso de personas morales establecer los doce dígitos.',
    'Tipo de adeudo. Seleccionar cualquiera de las siguientes opciones: crédito hipotecario, crédito automotriz, crédito personal, tarjeta de crédito bancaria, tarjeta de crédito departamental y préstamo personal, otros. Se entenderá por crédito personal, aquel obtenido ante una institución de crédito o bancaria. Se entenderá por préstamo personal, aquel obtenido a través de un familiar, amigo y/o conocido del declarante.',
    'Número de cuenta o contrato. Señalar el número de contrato, cuenta o cualquier dato que permita su identificación, en caso de préstamo personal se indicará no aplica.',
    'Fecha de adquisición del adeudo / Pasivo. Indicar la fecha en que adquirió el adeudo.',
    'Monto original del adeudo / Pasivo. Es necesario capturar cantidades sin comas, sin puntos, sin centavos y sin ceros a la izquierda. El monto a reportar será el inicial al adeudo.',
    'Tipo de moneda. Seleccionar la moneda relativa al adeudo.',
    'Saldo insoluto. Es necesario capturar cantidades sin comas, sin puntos, sin centavos y sin ceros a la izquierda.',
    'Otorgante del crédito. Seleccionar si es persona física o persona moral.',
    'Nombre, institución o razón social (si aplica). Señalar el nombre de la institución donde contrajo la deuda.',
    'RFC. En caso de personas físicas proporcionar los trece dígitos. En caso de personas morales establecer los doce dígitos.',
    'Dónde se localiza el adeudo. Indicar si se encuentra en México o en el extranjero, debiendo señalar el país donde se localiza.',
    'Aclaraciones / Observaciones. En este espacio podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
  columnas: [
    { campo: 'titularAdeudoId', titulo: 'Titular del adeudo' },
    { campo: 'tipoAdeudoId', titulo: 'Tipo de adeudo' },
    { campo: 'numeroCuenta', titulo: 'Número de cuenta o contrato' },
    { campo: 'saldoInsoluto', titulo: 'Saldo insoluto' },
  ],
  campos: [],
  grupos: [
    {
      titulo: 'Datos del adeudo',
      campos: [
        {
          nombre: 'titularAdeudoId',
          etiqueta: 'Titular del adeudo: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'titulares',
        },
        {
          nombre: 'tipoAdeudoId',
          etiqueta: 'Tipo de adeudo: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'tiposAdeudo',
        },
        {
          nombre: 'plazoMeses',
          etiqueta: 'Plazo en meses: *',
          tipo: 'numero',
          requerido: true,
          maxLength: 3,
          placeholder: '24',
        },
        {
          nombre: 'especifiqueAdeudo',
          etiqueta: 'Especifique: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Préstamo personal',
          visibleSi: { campo: 'tipoAdeudoId', valores: [7] },
        },
      ],
    },
    {
      titulo: 'Cuenta, monto y saldo',
      campos: [
        {
          nombre: 'numeroCuenta',
          etiqueta: 'Número de cuenta o contrato: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 16,
          patron: '^[0-9A-Za-zÀ-ÖØ-öø-ÿ ,.-]{1,16}$',
          mensajePatron: 'Máximo 16 letras, números o signos (, . -).',
          placeholder: '0123456789',
        },
        {
          nombre: 'fechaAdquisicion',
          etiqueta: 'Fecha de adquisición del adeudo / pasivo: *',
          tipo: 'fecha',
          requerido: true,
        },
        {
          nombre: 'montoAdeudo',
          etiqueta: 'Monto original del adeudo / pasivo: *',
          tipo: 'numero',
          requerido: true,
          maxLength: 9,
          placeholder: '15000',
        },
        {
          nombre: 'tipoMoneda',
          etiqueta: 'Tipo de moneda: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'monedas',
        },
        {
          // Como el viejo: el nombre del saldo cambia según el tipo de movimiento.
          nombre: 'saldoInsoluto',
          etiqueta: 'Saldo insoluto (a la fecha de conclusión): *',
          etiquetaPorTipo: {
            1: 'Saldo insoluto (a la fecha de ingreso): *',
            2: 'Saldo insoluto (a la fecha de ingreso): *',
            3: 'Saldo insoluto (al 31 de diciembre del año inmediato anterior): *',
          },
          tipo: 'numero',
          requerido: true,
          maxLength: 9,
          placeholder: '15000',
        },
      ],
    },
    {
      titulo: 'Codeudor',
      visibleSi: { campo: 'titularAdeudoId', valores: TITULARES_CON_CODEUDOR },
      campos: [
        {
          nombre: 'codeudorId',
          etiqueta: 'Codeudor: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'tiposPersona',
          privado: true,
        },
        {
          nombre: 'nombreCodeudor',
          etiqueta: 'Nombre o denominación / razón social del codeudor: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Nombre Apellido Apellido',
          privado: true,
        },
        {
          nombre: 'rfcCodeudor',
          etiqueta: 'RFC: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 13,
          patron: PATRON_RFC_AMBOS,
          mensajePatron: MENSAJE_RFC_AMBOS,
          placeholder: 'GOLM850312AB1 o SIC150310QR5',
          privado: true,
        },
      ],
    },
    {
      titulo: 'Otorgante del crédito',
      campos: [
        {
          nombre: 'tipoOtorganteId',
          etiqueta: 'Otorgante del crédito: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'tiposPersona',
        },
        {
          nombre: 'nombreOtorgante',
          etiqueta: 'Nombre, institución o razón social del otorgante: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Banco Ejemplo, S.A.',
        },
        {
          nombre: 'rfcOtorgante',
          etiqueta: 'RFC del otorgante (obligatorio si es persona moral):',
          tipo: 'texto',
          maxLength: 13,
          patron: PATRON_RFC_AMBOS,
          mensajePatron: MENSAJE_RFC_AMBOS,
          placeholder: 'GOLM850312AB1 o SIC150310QR5',
        },
      ],
    },
    {
      titulo: 'Localización del adeudo',
      campos: [
        {
          nombre: 'ubicacionAdeudoId',
          etiqueta: 'Localización del adeudo: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'ubicaciones',
        },
        {
          nombre: 'entidadFederativa',
          etiqueta: 'Entidad federativa: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'entidades',
          visibleSi: { campo: 'ubicacionAdeudoId', valores: [1] },
        },
        {
          nombre: 'paisId',
          etiqueta: 'País donde se localiza: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'paises',
          visibleSi: { campo: 'ubicacionAdeudoId', valores: [2] },
        },
      ],
    },
    {
      titulo: 'Aclaraciones u observaciones',
      campos: [
        {
          nombre: 'aclaracionesObservaciones',
          etiqueta: 'Aclaraciones / Observaciones:',
          tipo: 'textarea',
          maxLength: 2000,
          ancho: 'completo',
          privado: true,
        },
      ],
    },
  ],
};
