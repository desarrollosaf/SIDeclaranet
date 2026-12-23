import { ConfigSeccion } from './tipos';
import { MENSAJE_RFC_MORAL, PATRON_RFC_MORAL } from './patrones';

// ¿Participa en la toma de decisiones de alguna de estas instituciones? (ParticipaDecision/*).
export const TOMA_DECISIONES: ConfigSeccion = {
  clave: 'toma-decisiones',
  titulo: '¿PARTICIPA EN LA TOMA DE DECISIONES DE ALGUNA DE ESTAS INSTITUCIONES?',
  // Como el viejo: todo se resalta cuando el titular no es el declarante (1).
  privadoSi: { campo: 'tipoRelacionesId', noVacio: true, distintoDe: [1] },
  subtitulo: 'Hasta los dos últimos años',
  instrucciones:
    'Refiere a la condición de pertenencia formal del declarante a alguna institución y que cuente con poder de decisión en ella. Deberá reportar hasta los últimos dos años.',
  instruccionesLista: [
    'Organizaciones de la sociedad civil',
    'Organizaciones benéficas',
    'Partidos políticos',
    'Gremios / Sindicatos',
  ],
  // Renglones «Agregar» / «Ninguno» de la lista (texto propio, sin «pulse»).
  leyendas: {
    agregar: 'Seleccione si desea registrar información de toma de decisiones en instituciones.',
    ninguno: 'Seleccione si no participa en la toma de decisiones de instituciones.',
    conRegistros:
      'Seleccione si desea agregar otro registro de toma de decisiones en instituciones; de lo contrario, vaya al siguiente apartado.',
  },
  ayuda: [
    'Declarante, pareja, dependiente económico. Señalar quién tiene participación en la empresa sociedad o asociación.',
    'Tipo de institución. Señalar del catálogo, alguna de las siguientes: organizaciones de la sociedad civil, organizaciones benéficas, partidos políticos, gremios / sindicatos, otro, especifique.',
    'Nombre de la institución. Proporcionar la denominación o razón social de la institución, tal y como se encuentra registrada formalmente.',
    'RFC. Proporcionar los 12 dígitos del registro de la institución.',
    'Puesto / Rol. Indicar el cargo o función que ejerce el declarante.',
    'Fecha de inicio de participación dentro de la institución. Señalar la fecha en que inició funciones en la institución u organización.',
    'Recibe remuneración por su participación. Indicar sí o no.',
    'Monto mensual neto. Especificar el monto mensual neto, sin centavos que percibe por su participación.',
    'Lugar donde se ubica. Indicar si se encuentra en México, debiendo señalar entidad federativa o en el extranjero, debiendo señalar el país donde se localiza.',
    'Aclaraciones / Observaciones. En este espacio podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
  columnas: [
    { campo: 'tipoRelacionesId', titulo: 'Titular' },
    { campo: 'tipoInstitucionesId', titulo: 'Tipo de institución' },
    { campo: 'nombreInstitucion', titulo: 'Nombre de la institución' },
    { campo: 'puestoRol', titulo: 'Puesto / Rol' },
    { campo: 'montoMensual', titulo: 'Monto mensual neto' },
  ],
  campos: [],
  grupos: [
    {
      titulo: 'Institución',
      campos: [
        {
          nombre: 'tipoRelacionesId',
          etiqueta: 'Titular de la participación: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'titulares',
        },
        {
          nombre: 'tipoInstitucionesId',
          etiqueta: 'Tipo de institución: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'instituciones',
        },
        {
          nombre: 'especifiqueInstitucion',
          etiqueta: 'Especifique: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Asociación de colonos',
          visibleSi: { campo: 'tipoInstitucionesId', valores: [5] },
        },
        {
          nombre: 'nombreInstitucion',
          etiqueta: 'Nombre de la institución: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Fundación Ejemplo, A.C.',
        },
        {
          nombre: 'rfc',
          etiqueta: 'RFC: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 12,
          patron: PATRON_RFC_MORAL,
          mensajePatron: MENSAJE_RFC_MORAL,
          placeholder: 'SIC150310QR5',
        },
      ],
    },
    {
      titulo: 'Participación',
      campos: [
        {
          nombre: 'puestoRol',
          etiqueta: 'Puesto / Rol: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Consejero',
        },
        {
          nombre: 'fechaInicio',
          etiqueta: 'Fecha de inicio de participación en la institución: *',
          tipo: 'fecha',
          requerido: true,
        },
        {
          nombre: 'remuneracion',
          etiqueta: '¿Recibe remuneración por su participación? *',
          tipo: 'select',
          requerido: true,
          opciones: [
            { id: 1, nombre: 'SÍ' },
            { id: 2, nombre: 'NO' },
          ],
        },
        {
          nombre: 'montoMensual',
          etiqueta: 'Monto mensual neto: *',
          tipo: 'numero',
          requerido: true,
          maxLength: 8,
          placeholder: '15000',
          visibleSi: { campo: 'remuneracion', valores: [1] },
        },
      ],
    },
    {
      titulo: 'Ubicación',
      campos: [
        {
          nombre: 'lugaresUbicacionId',
          etiqueta: 'Lugar donde se ubica: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'lugares',
        },
        {
          nombre: 'entidadesId',
          etiqueta: 'Entidad federativa: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'entidades',
          visibleSi: { campo: 'lugaresUbicacionId', valores: [1] },
        },
        {
          nombre: 'pais',
          etiqueta: 'País donde se localiza: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'País Ejemplo',
          visibleSi: { campo: 'lugaresUbicacionId', valores: [2] },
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
