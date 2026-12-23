import { ConfigSeccion } from './tipos';
import { MENSAJE_RFC_MORAL, PATRON_RFC_MORAL } from './patrones';

// Participación económica o financiera en empresas, sociedades y asociaciones (ParticipacionEmpresas/*).
export const PARTICIPACION_EMPRESAS: ConfigSeccion = {
  clave: 'participacion-empresas',
  titulo:
    'PARTICIPACIÓN ECONÓMICA O FINANCIERA EN EMPRESAS, SOCIEDADES Y ASOCIACIONES, DEL DECLARANTE, CONCUBINA, CONCUBINARIO, FAMILIARES CONSANGUÍNEOS HASTA EL CUARTO GRADO, POR AFINIDAD O CIVIL Y / O DEPENDIENTES ECONÓMICOS',
  subtitulo: 'Hasta los dos últimos años',
  instrucciones:
    'Deberá señalar la información de CADA UNA de las empresas, sociedades o asociaciones donde el declarante, pareja y/o dependientes económicos, participan como socios, accionistas, comisarios, representantes, apoderados, colaboradores, beneficiarios u otros.',
  aviso:
    'Todos los datos de la participación en empresas, sociedades, asociación civil, organizaciones, consejos y consultorías del declarante, cónyuge, concubina, concubinario, familiares consanguíneos hasta el cuarto grado por afinidad o civil y / o dependientes económicos, no serán públicos.',
  // Renglones «Agregar» / «Ninguno» de la lista (texto propio, sin «pulse»).
  leyendas: {
    agregar: 'Seleccione si desea registrar información de participación en empresas.',
    ninguno: 'Seleccione si no tiene participación en empresas, sociedades o asociaciones.',
    conRegistros:
      'Seleccione si desea agregar otro registro de participación en empresas; de lo contrario, vaya al siguiente apartado.',
  },
  ayuda: [
    'El declarante deberá señalar si tiene o no participación en empresas, sociedades o asociaciones, tales como socio, accionista, comisario, representante, apoderado, colaborador, beneficiario u otro, especifique. Deberá reportar hasta los últimos dos años.',
    'Declarante, concubina, concubinario, familiares consanguíneos hasta el cuarto grado, por afinidad o civil y/o dependientes económicos. Señalar quién tiene participación en la empresa sociedad o asociación.',
    'Nombre de la empresa, sociedad o asociación. Señalar el nombre o razón social completo de la empresa, sociedad o asociación, tal y como aparece en el documento legal en el que participe.',
    'RFC. Proporcionar los 12 dígitos del registro de la empresa, sociedad o asociación en la cual participa.',
    'Porcentaje de participación de acuerdo a escritura. Indicar el porcentaje de participación en la empresa, sociedad o asociación.',
    'Tipo de participación. Seleccionar de la lista desplegable una de las siguientes opciones: socio, accionista, comisario, representante, apoderado, colaborador, beneficiario u otro, especifique.',
    '¿Recibe remuneración por su participación? Señalar sí o no.',
    'Monto mensual neto. Especificar el monto mensual neto, sin centavos, que percibe por su participación.',
    'Lugar donde se ubica. Indicar si se encuentra en México, debiendo señalar entidad federativa o en el extranjero el país donde se localiza.',
    'Sector productivo al que pertenece. Elegir el sector al que pertenece la empresa, sociedad o asociación. En caso de señalar otro, especifique.',
    'Aclaraciones / Observaciones. En este espacio el declarante podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
  columnas: [
    { campo: 'nombreEmpresa', titulo: 'Nombre de la empresa' },
    { campo: 'relacionTransmisoresId', titulo: 'Titular' },
    { campo: 'tipoParticipacionId', titulo: 'Tipo de participación' },
    { campo: 'sectorProductivoId', titulo: 'Sector' },
    { campo: 'partUbicacionId', titulo: 'Lugar donde se ubica' },
  ],
  campos: [],
  grupos: [
    {
      titulo: 'Titular y empresa',
      campos: [
        {
          nombre: 'relacionTransmisoresId',
          etiqueta: 'Titular de la participación: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'titulares',
        },
        {
          nombre: 'participacionOtro',
          etiqueta: 'Especifique: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Cuñado',
          visibleSi: { campo: 'relacionTransmisoresId', valores: [20] },
        },
        {
          nombre: 'nombreEmpresa',
          etiqueta: 'Nombre de la empresa, sociedad o asociación civil: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Empresa Ejemplo, S.A. de C.V.',
        },
        {
          nombre: 'rfcEmpresa',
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
      titulo: 'Participación y remuneración',
      campos: [
        {
          nombre: 'porcentaje',
          etiqueta: 'Porcentaje de participación de acuerdo a escrituras: *',
          tipo: 'numero',
          requerido: true,
          maxLength: 3,
          placeholder: '50',
        },
        {
          nombre: 'tipoParticipacionId',
          etiqueta: 'Tipo de participación: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'tiposParticipacion',
        },
        {
          nombre: 'tipoSociedadId',
          etiqueta: 'Tipo de sociedad: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'tiposSociedad',
        },
        {
          nombre: 'especifiqueSociedad',
          etiqueta: 'Especifique sociedad: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Sociedad cooperativa',
        },
        {
          nombre: 'tipoModalidadId',
          etiqueta: 'Modalidad de la participación: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'modalidades',
        },
        {
          nombre: 'tipoRespuestaId',
          etiqueta: '¿Recibe remuneración por su participación? *',
          tipo: 'select',
          requerido: true,
          catalogo: 'respuestas',
        },
        {
          nombre: 'montoMensual',
          etiqueta: 'Monto mensual neto: *',
          tipo: 'numero',
          requerido: true,
          maxLength: 10,
          placeholder: '15000',
          visibleSi: { campo: 'tipoRespuestaId', valores: [1] },
        },
      ],
    },
    {
      titulo: 'Ubicación y sector',
      campos: [
        {
          nombre: 'partUbicacionId',
          etiqueta: 'Lugar donde se ubica: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'lugares',
        },
        {
          nombre: 'sectorProductivoId',
          etiqueta: 'Sector productivo al que pertenece: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'sectores',
        },
        {
          nombre: 'especSector',
          etiqueta: 'Especifique: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Energético',
          visibleSi: { campo: 'sectorProductivoId', valores: [17] },
        },
        {
          nombre: 'entidadId',
          etiqueta: 'Entidad federativa:',
          tipo: 'select',
          catalogo: 'entidades',
          visibleSi: { campo: 'partUbicacionId', valores: [1] },
        },
        {
          nombre: 'paisId',
          etiqueta: 'País donde se localiza:',
          tipo: 'select',
          catalogo: 'paises',
          visibleSi: { campo: 'partUbicacionId', valores: [2] },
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
        },
      ],
    },
  ],
};
