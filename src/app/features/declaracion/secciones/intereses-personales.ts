import { ConfigSeccion } from './tipos';
import { MENSAJE_RFC_FISICA, PATRON_RFC_FISICA } from './patrones';

const NOMBRE = "^[a-zA-ZÀ-ÿĀ-žŒœ∂ð ,.'-]{2,48}$";
const MENSAJE_NOMBRE = 'Solo letras, de 2 a 48 caracteres';

// Intereses personales (interesesPersonales/*): intereses, múltiple. Datos del familiar y su
// actividad laboral en el sector público (en el servidor se guarda en experiencias_laborales).
export const INTERESES_PERSONALES: ConfigSeccion = {
  clave: 'intereses-personales',
  titulo: 'Intereses personales',
  // Renglones «Agregar» / «Ninguno» de la lista (texto propio, sin «pulse»).
  leyendas: {
    agregar: 'Seleccione si desea adicionar información de intereses personales.',
    ninguno: 'Seleccione si no tiene intereses personales.',
    conRegistros:
      'Seleccione si desea agregar otro registro de intereses personales; de lo contrario, vaya al siguiente apartado.',
  },
  ayuda: [
    'Deberá declarar intereses personales del declarante que pudieran influir en el empleo, cargo o comisión: Datos del cónyuge, concubina o concubinario y dependientes económicos que laboren en el Gobierno Federal, Estatal o Municipal, o en órganos autónomos. Familiares consanguíneos hasta el cuarto grado, por afinidad o civil, que laboren en el Gobierno Federal, Estatal o Municipal o en órganos autónomos. Entiéndase por familiares consanguíneos hasta el cuarto grado, a los siguientes: padre, madre, hijo, abuelo, abuela, hermano, hermana, nieto, nieta, primo, prima, sobrino, sobrina, bisabuelo, bisabuela, tíos abuelos y sobrinos nietos. Entiéndase por familiares por afinidad hasta el cuarto grado, a los siguientes: padre del cónyuge, madre del cónyuge, hijo del cónyuge, abuelo, abuela del cónyuge, hermano o hermana del cónyuge, nieto o nieta del cónyuge, primo o prima del cónyuge, sobrino o sobrina del cónyuge, bisabuelo o bisabuela del cónyuge, tíos abuelos del cónyuge, sobrinos nietos del cónyuge, nuera y yerno. Entiéndase por familiares por parentesco civil, a los siguientes: adoptante y adoptado.',
    'Actividad laboral. Indicar si el cónyuge, concubina / concubinario o familiares de los establecidos en la lista que se despliega hasta el cuarto grado consanguíneo, por afinidad o civil, se encuentran trabajando en el sector público. De ser el caso, debe llenar los siguientes campos:',
    'Sector público. Nivel / orden de gobierno. Seleccionar el orden de gobierno en el que se encuentra: federal, estatal o municipal / alcaldía.',
    'Ámbito público. Señalar la naturaleza jurídica al que pertenece: ejecutivo, legislativo, judicial u órgano autónomo.',
    'Nombre del ente público. Señalar el ente público al cual se encuentra adscrita la plaza.',
    'Empleo, cargo o comisión. Señalar el nombre del empleo, cargo o comisión que se establece en su recibo de nómina, nombramiento, contrato u oficio de comisión.',
    'Especifique función principal. Señalar cuál es la función o actividad principal que desempeña.',
    'Fecha de ingreso al empleo. Señalar la fecha en que inició empleo, cargo o comisión.',
    'Aclaraciones / Observaciones. En este espacio el declarante podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
  columnas: [
    { campo: 'nombreCompleto', titulo: 'Nombre' },
    { campo: 'parentescoRelacionesId', titulo: 'Parentesco o relación' },
    { campo: 'rfc', titulo: 'RFC' },
    { campo: 'entePublico', titulo: 'Nombre del ente público' },
    { campo: 'areaAdscripcion', titulo: 'Área de adscripción' },
    { campo: 'cargoComision', titulo: 'Empleo, cargo o comisión' },
  ],
  campos: [],
  grupos: [
    {
      titulo: 'Datos de la persona',
      campos: [
        {
          nombre: 'nombre',
          etiqueta: 'Nombre: *',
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
      titulo: 'Relación y nacionalidad',
      campos: [
        {
          nombre: 'parentescoRelacionesId',
          etiqueta: 'Parentesco o relación con el declarante: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'parentescos',
          privado: true,
        },
        {
          nombre: 'otroEspecifique',
          etiqueta: 'Especifique relación: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Ahijado',
          privado: true,
          // parentesco_relaciones 23 = otro.
          visibleSi: { campo: 'parentescoRelacionesId', valores: [23] },
        },
        {
          nombre: 'respuestasId',
          etiqueta: '¿Es ciudadano extranjero?: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'respuestas',
          privado: true,
        },
        {
          nombre: 'curp',
          etiqueta: 'CURP: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 18,
          patron:
            '^[A-Z]{4}[0-9]{2}(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])[HM](AS|BC|BS|CC|CL|CM|CS|CH|DF|DG|GT|GR|HG|JC|MC|MN|MS|NT|NL|OC|PL|QT|QR|SP|SL|SR|TC|TS|TL|VZ|YN|ZS|NE)[A-Z]{3}[0-9A-Z][0-9]$',
          mensajePatron: 'La CURP no es válida',
          placeholder: 'GOLM850312MMCNPR09',
          privado: true,
          // respuestas 2 = no es ciudadano extranjero.
          visibleSi: { campo: 'respuestasId', valores: [2] },
        },
      ],
    },
    {
      titulo: 'Actividad laboral',
      campos: [
        {
          nombre: 'ambitoSectorId',
          etiqueta: 'Ámbito / Sector: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'ambitosSector',
          privado: true,
        },
        {
          nombre: 'nivelOrdenGobiernoId',
          etiqueta: 'Nivel / Orden de gobierno: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'nivelesGobierno',
          privado: true,
        },
        {
          nombre: 'ambitoPublicoId',
          etiqueta: 'Ámbito público: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'ambitosPublicos',
          privado: true,
        },
        {
          nombre: 'entePublico',
          etiqueta: 'Nombre del ente público: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Dependencia Ejemplo',
          privado: true,
        },
        {
          nombre: 'areaAdscripcion',
          etiqueta: 'Área de adscripción: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Área Ejemplo',
          privado: true,
        },
        {
          nombre: 'cargoComision',
          etiqueta: 'Empleo, cargo o comisión: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Jefe de departamento',
          privado: true,
        },
        {
          nombre: 'funcionPricipal',
          etiqueta: 'Especifique función principal: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 1000,
          placeholder: 'Elaborar y pagar la nómina',
          privado: true,
        },
        {
          nombre: 'fechaIngreso',
          etiqueta: 'Fecha de ingreso al empleo: *',
          tipo: 'fecha',
          requerido: true,
          privado: true,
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
