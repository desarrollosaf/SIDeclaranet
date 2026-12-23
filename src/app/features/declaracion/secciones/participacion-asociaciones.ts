import { ConfigSeccion } from './tipos';
import { MENSAJE_RFC_FISICA, PATRON_RFC_FISICA } from './patrones';

const NOMBRE = "^[a-zA-ZÀ-ÿĀ-žŒœ∂ð ,.'-]{2,48}$";
const MENSAJE_NOMBRE = 'Solo letras, de 2 a 48 caracteres';

// Participación en asociaciones (views/participaciones): intereses, múltiple.
export const PARTICIPACION_ASOCIACIONES: ConfigSeccion = {
  clave: 'participacion-asociaciones',
  titulo: 'Participaciones',
  subtitulo: 'Hasta los dos últimos años',
  // Renglones «Agregar» / «Ninguno» de la lista (texto propio, sin «pulse»).
  leyendas: {
    agregar: 'Seleccione si desea adicionar información de participación en asociaciones.',
    ninguno: 'Seleccione si no tiene participaciones en asociaciones.',
    conRegistros:
      'Seleccione si desea agregar otro registro de participación en asociaciones; de lo contrario, vaya al siguiente apartado.',
  },
  ayuda: [
    'Participación del declarante, cónyuge, concubina, concubinario, familiares consanguíneos hasta el cuarto grado por afinidad o civil y / o dependientes económicos en asociaciones, organizaciones y asociaciones civiles, consejos y consultorías a la fecha de inicio del cargo o conclusión de este.',
    'Entiéndase por familiares consanguíneos hasta el cuarto grado a los siguientes: padre, madre, hijo, abuelo (a), hermano (a), nieto (a), primo (a), sobrino (a), bisabuelo (a), tíos abuelos y sobrinos nietos.',
    'Entiéndase por familiares por afinidad hasta el cuarto grado, a los siguientes: padre del cónyuge, madre del cónyuge, hijo del cónyuge, abuelo (a) del cónyuge, hermano (a) del cónyuge, nieto (a) del cónyuge, primo (a) del cónyuge, sobrino (a) del cónyuge, bisabuelo (a) del cónyuge, tíos abuelos del cónyuge, sobrinos nietos del cónyuge, nuera y yerno.',
    'Entiéndase como familiares consanguíneos hasta el segundo grado, por consanguinidad, a los siguientes: padre, madre, hijo, abuelos, hermanos y nietos.',
    'Entiéndase por familiares por parentesco civil a los siguientes: adoptante y adoptado.',
    'En el caso de ser así, deberá declarar lo siguiente:',
    'Naturaleza del vínculo: socio o colaborador.',
    'Frecuencia anual.',
    'Tipo de persona jurídica colectiva: instituciones de derecho público, sociedades o asociaciones de derecho privado, fundación, asociación gremial, sindicato o federación de organizaciones de trabajadores, junta de vecinos u otra organización comunitaria, iglesia o entidad religiosa.',
    'Tipo de colaboración: cuotas, servicios profesionales, participación voluntaria, participación remunerada.',
    'La participación presente o pasada del servidor público y del cónyuge, dependientes económicos o familiares hasta el segundo grado, en direcciones y consejos de administración, participación accionaria en sociedades, préstamos, créditos y obligaciones financieras.',
    'Aclaraciones / Observaciones. En este espacio el declarante podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
  columnas: [
    { campo: 'nombreCompleto', titulo: 'Nombre' },
    { campo: 'rfc', titulo: 'RFC' },
    { campo: 'fechaNacimiento', titulo: 'Fecha de nacimiento' },
    { campo: 'tipoTitularDonativoId', titulo: 'Participación económica' },
    { campo: 'institucionParticipacionId', titulo: 'Institución' },
    { campo: 'frecuenciaAnual', titulo: 'F / A' },
  ],
  campos: [],
  grupos: [
    {
      titulo: 'Datos de la persona',
      campos: [
        {
          nombre: 'nombre',
          etiqueta: 'Nombre (s): *',
          tipo: 'texto',
          requerido: true,
          maxLength: 48,
          patron: NOMBRE,
          mensajePatron: MENSAJE_NOMBRE,
          placeholder: 'Nombre',
          privado: true,
        },
        {
          nombre: 'primerApellido',
          etiqueta: 'Primer apellido: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 48,
          patron: NOMBRE,
          mensajePatron: MENSAJE_NOMBRE,
          placeholder: 'Apellido',
          privado: true,
        },
        {
          nombre: 'segundoApellido',
          etiqueta: 'Segundo apellido:',
          tipo: 'texto',
          maxLength: 48,
          patron: NOMBRE,
          mensajePatron: MENSAJE_NOMBRE,
          placeholder: 'Apellido',
          privado: true,
        },
        {
          nombre: 'fechaNacimiento',
          etiqueta: 'Fecha de nacimiento: *',
          tipo: 'fecha',
          requerido: true,
          privado: true,
        },
        {
          nombre: 'rfc',
          etiqueta: 'RFC: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 13,
          patron: PATRON_RFC_FISICA,
          mensajePatron: MENSAJE_RFC_FISICA,
          placeholder: 'GOLM850312AB1',
          privado: true,
        },
      ],
    },
    {
      titulo: 'Participación',
      campos: [
        {
          nombre: 'tipoTitularDonativoId',
          etiqueta: 'Títular de la participación económica: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'titulares',
        },
        {
          nombre: 'institucionParticipacionId',
          etiqueta: 'Institución en la que participa: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'instituciones',
        },
        {
          nombre: 'tipoParticipacionId',
          etiqueta: 'Naturaleza del vínculo: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'vinculos',
        },
        {
          nombre: 'frecuenciaAnual',
          etiqueta: 'Frecuencia anual: *',
          tipo: 'numero',
          requerido: true,
          maxLength: 5,
          patron: '^[0-9]{1,5}$',
          mensajePatron: 'Captura un entero de 1 a 10000',
          placeholder: '12',
        },
        {
          nombre: 'tipoOrganizacionId',
          etiqueta: 'Tipo de persona jurídica colectiva: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'organizaciones',
        },
        {
          nombre: 'tipoColaboracionId',
          etiqueta: 'Tipo de colaboración: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'colaboraciones',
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
          maxLength: 1000,
          ancho: 'completo',
          privado: true,
        },
      ],
    },
  ],
};
