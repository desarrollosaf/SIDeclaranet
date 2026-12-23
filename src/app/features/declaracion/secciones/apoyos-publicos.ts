import { ConfigSeccion } from './tipos';

// Apoyos o beneficios públicos (apoyoBeneficiosDeclarante/*).
// «Especifique forma de recepción» (saldo_a_la_fecha) del formulario viejo solo aparecía
// deshabilitado cuando no había forma de recepción elegida: no se captura.
export const APOYOS_PUBLICOS: ConfigSeccion = {
  clave: 'apoyos-publicos',
  titulo: 'APOYOS O BENEFICIOS PÚBLICOS',
  subtitulo: 'Hasta los dos últimos años',
  instrucciones:
    'Es la contribución monetaria o en especie que otorga un ente público al declarante, pareja y/o dependientes económicos. El apoyo en especie se refiere a cualquier contribución, utilizando bienes, servicios o beneficios de naturaleza diferente al dinero. Deberá señalar la información de CADA UNO de los apoyos o beneficios públicos recibidos por el declarante, pareja y/o dependientes económicos.',
  // Renglones «Agregar» / «Ninguno» de la lista (texto propio, sin «pulse»).
  leyendas: {
    agregar: 'Seleccione si desea adicionar información de apoyos o beneficios públicos.',
    ninguno: 'Seleccione si no tiene apoyos o beneficios públicos.',
    conRegistros:
      'Seleccione si desea agregar otro registro de apoyos o beneficios públicos; de lo contrario, vaya al siguiente apartado.',
  },
  ayuda: [
    'Beneficio de algún programa público. Son las personas que reciben el apoyo o beneficio público. De las opciones del catálogo indicar quién o quiénes son los beneficiarios, señalar las veces que sean necesarias.',
    'Nombre del programa. Proporcionar el nombre del programa por el cual recibe el apoyo o beneficio público.',
    'Institución que otorga el apoyo. Señalar el nombre de la institución que le esté dando el apoyo.',
    'Nivel u orden de gobierno. Seleccionar el orden de gobierno por medio del cual recibe el apoyo o beneficio público: Federal, Estatal o Municipal/Alcaldía.',
    'Tipo de apoyo. Seleccionar del listado desplegable: subsidio (ayuda económica que una persona recibe de un organismo oficial para satisfacer una necesidad determinada), servicio (actividad o asistencia de un ente público, en favor del declarante), obra (materiales o servicios a favor del declarante para construcción), otro, especifique.',
    'Forma de recepción del beneficio. Señalar si el apoyo recibido es monetario o en especie, en caso de haber seleccionado monetario deberá seleccionar el tipo de moneda.',
    'Monto mensual aproximado del beneficio. Es necesario capturar cantidades sin comas, sin puntos, sin centavos y sin ceros a la izquierda. Indicar cantidad mensual del apoyo, si este no fuera mensual, realizar la operación aritmética a efecto de establecer la cantidad como lo solicita el formato.',
    'Especifique el apoyo. En caso de haber seleccionado en especie deberá describir en qué consiste el apoyo o beneficio.',
    'Aclaraciones / Observaciones. En este espacio podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
  columnas: [
    { campo: 'titularApoyoId', titulo: 'Beneficiario' },
    { campo: 'nombrePrograma', titulo: 'Nombre del programa' },
    { campo: 'nombreInstitucion', titulo: 'Institución' },
    { campo: 'nivelOrdenGobiernoId', titulo: 'Nivel u orden de gobierno' },
    { campo: 'tipoApoyoId', titulo: 'Tipo de apoyo' },
  ],
  campos: [],
  grupos: [
    {
      titulo: 'Beneficiario y programa',
      campos: [
        {
          nombre: 'titularApoyoId',
          etiqueta: 'Titular del apoyo o beneficio: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'titulares',
        },
        {
          nombre: 'especifiqueTitular',
          etiqueta: 'Especifique: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Sobrino',
          visibleSi: { campo: 'titularApoyoId', valores: [23] },
        },
        {
          nombre: 'nombrePrograma',
          etiqueta: 'Nombre del programa: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Programa Ejemplo',
        },
        {
          nombre: 'nombreInstitucion',
          etiqueta: 'Institución que otorga el apoyo: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Dependencia Ejemplo',
        },
        {
          nombre: 'nivelOrdenGobiernoId',
          etiqueta: 'Nivel u orden de gobierno: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'nivelesGobierno',
        },
      ],
    },
    {
      titulo: 'Apoyo recibido',
      campos: [
        {
          nombre: 'tipoApoyoId',
          etiqueta: 'Tipo de apoyo: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'tiposApoyo',
        },
        {
          nombre: 'especifiqueApoyo',
          etiqueta: 'Especifique: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Subsidio para vivienda',
          visibleSi: { campo: 'tipoApoyoId', valores: [4] },
        },
        {
          nombre: 'formaRecepcionId',
          etiqueta: 'Forma de recepción del beneficio: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'formasRecepcion',
        },
        {
          nombre: 'tipoDeMonedaId',
          etiqueta: 'Tipo de moneda: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'monedas',
          visibleSi: { campo: 'formaRecepcionId', valores: [1] },
        },
        {
          nombre: 'especifiqueEspecie',
          etiqueta: 'Especifique especie: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Despensa',
          // Como el viejo: cualquier forma de recepción distinta de monetario (1) es en especie.
          visibleSi: { campo: 'formaRecepcionId', noVacio: true, distintoDe: [1] },
        },
        {
          nombre: 'montoMensual',
          etiqueta: 'Monto mensual aproximado del beneficio: *',
          tipo: 'numero',
          requerido: true,
          maxLength: 10,
          placeholder: '15000',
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
          maxLength: 5000,
          ancho: 'completo',
          privado: true,
        },
      ],
    },
  ],
};
