import { ConfigSeccion } from './tipos';
import {
  MENSAJE_RFC_FISICA,
  MENSAJE_RFC_MORAL,
  PATRON_RFC_FISICA,
  PATRON_RFC_MORAL,
} from './patrones';

// Representación (Representacion/*). El nombre y RFC del representante son una sola columna en
// el servidor: se capturan en campos distintos según sea persona física (1) o moral.
export const REPRESENTACION: ConfigSeccion = {
  clave: 'representacion',
  titulo: 'REPRESENTACIÓN',
  // Como el viejo: todo se resalta cuando el titular no es el declarante (1).
  privadoSi: { campo: 'titularId', noVacio: true, distintoDe: [1] },
  subtitulo: 'Hasta los dos últimos años',
  instrucciones:
    'Es cuando el declarante actúa a nombre de otra persona física o moral (representante) o cuando una persona actúa a nombre del declarante (representado). Deberá reportar hasta los últimos dos años.',
  aviso:
    'Todos los datos de representación de la pareja o dependientes económicos no serán públicos.',
  // Renglones «Agregar» / «Ninguno» de la lista (texto propio, sin «pulse»).
  leyendas: {
    agregar: 'Seleccione si desea registrar información de representación.',
    ninguno: 'Seleccione si no tiene información de representación que registrar.',
    conRegistros:
      'Seleccione si desea agregar otro registro de representación; de lo contrario, vaya al siguiente apartado.',
  },
  ayuda: [
    'Declarante, pareja, dependiente económico. Señalar quién tiene la representación (representante o representado).',
    'Tipo de representación. Indicar si es representante o representado.',
    'Fecha de inicio de la representación. Indicar la fecha en que comenzó la representación.',
    'Representante / Representado. Seleccionar si es persona física o persona moral.',
    'Nombre o razón social del representante/representado. Indicar el nombre o razón social completos de su representante o representado.',
    'RFC. En caso de personas físicas proporcionar los trece dígitos. En caso de personas morales establecer los doce dígitos del representante/representado.',
    'Recibe remuneración por su representación. Indicar sí o no le pagan por representar a alguien.',
    'Monto mensual neto de su representación. Especificar el monto mensual neto, sin centavos, que percibe por su representación.',
    'Lugar donde se ubica. Indicar si se encuentra en México, debiendo señalar entidad federativa o en el extranjero y el país donde se localiza.',
    'Sector productivo al que pertenece. Elegir el sector al que pertenece.',
    'Aclaraciones / Observaciones. En este espacio podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
  columnas: [
    { campo: 'tipoRepresentacionId', titulo: 'Representación' },
    { campo: 'titularId', titulo: 'Titular' },
    { campo: 'tipoSectorId', titulo: 'Sector' },
    { campo: 'lugarUbicaId', titulo: 'Lugar donde se ubica' },
    { campo: 'montoMensual', titulo: 'Monto mensual neto' },
  ],
  campos: [],
  grupos: [
    {
      titulo: 'Representación',
      campos: [
        {
          nombre: 'titularId',
          etiqueta: 'Titular de la representación: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'titulares',
        },
        {
          nombre: 'tipoRepresentacionId',
          etiqueta: 'Tipo de representación: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'tiposRepresentacion',
        },
        {
          nombre: 'fechaRepresentacion',
          etiqueta: 'Fecha de inicio de la representación: *',
          tipo: 'fecha',
          requerido: true,
        },
      ],
    },
    {
      titulo: 'Representante',
      campos: [
        {
          nombre: 'regimenRepresentanteId',
          etiqueta: 'Representante / Representado: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'regimenes',
        },
        {
          nombre: 'nombreRepresentanteFisica',
          etiqueta: 'Nombre del representante / Representado: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Nombre Apellido Apellido',
          visibleSi: { campo: 'regimenRepresentanteId', valores: [1] },
        },
        {
          nombre: 'rfcRepresentanteFisica',
          etiqueta: 'RFC: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 13,
          patron: PATRON_RFC_FISICA,
          mensajePatron: MENSAJE_RFC_FISICA,
          placeholder: 'GOLM850312AB1',
          visibleSi: { campo: 'regimenRepresentanteId', valores: [1] },
        },
        {
          nombre: 'nombreRepresentanteMoral',
          etiqueta: 'Razón social del representante / Representado: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Empresa Ejemplo, S.A. de C.V.',
          visibleSi: { campo: 'regimenRepresentanteId', valores: [2] },
        },
        {
          nombre: 'rfcRepresentanteMoral',
          etiqueta: 'RFC: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 12,
          patron: PATRON_RFC_MORAL,
          mensajePatron: MENSAJE_RFC_MORAL,
          placeholder: 'SIC150310QR5',
          visibleSi: { campo: 'regimenRepresentanteId', valores: [2] },
        },
      ],
    },
    {
      titulo: 'Remuneración y sector',
      campos: [
        {
          // Un representado (tipo 2) no recibe remuneración: no se pregunta.
          nombre: 'respuestaId',
          etiqueta: '¿Recibe remuneración por su representación? *',
          tipo: 'select',
          requerido: true,
          catalogo: 'respuestas',
          visibleSi: { campo: 'tipoRepresentacionId', valores: [1] },
        },
        {
          nombre: 'montoMensual',
          etiqueta: 'Monto mensual neto: *',
          tipo: 'numero',
          requerido: true,
          maxLength: 10,
          placeholder: '15000',
          visibleSi: { campo: 'respuestaId', valores: [1] },
        },
        {
          nombre: 'tipoSectorId',
          etiqueta: 'Sector productivo al que pertenece: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'sectores',
        },
        {
          nombre: 'especifique',
          etiqueta: 'Especifique: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Energético',
          visibleSi: { campo: 'tipoSectorId', valores: [17] },
        },
      ],
    },
    {
      titulo: 'Ubicación',
      campos: [
        {
          nombre: 'lugarUbicaId',
          etiqueta: 'Lugar donde se ubica: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'lugares',
        },
        {
          nombre: 'entidadId',
          etiqueta: 'Entidad federativa: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'entidades',
          visibleSi: { campo: 'lugarUbicaId', valores: [1] },
        },
        {
          nombre: 'paisId',
          etiqueta: 'País donde se localiza: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'paises',
          visibleSi: { campo: 'lugarUbicaId', noVacio: true, distintoDe: [1] },
        },
      ],
    },
    {
      titulo: 'Aclaraciones u observaciones',
      campos: [
        {
          nombre: 'observaciones',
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
