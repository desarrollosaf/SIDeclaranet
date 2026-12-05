import {
  gruposDomicilio,
  MENSAJE_CURP,
  MENSAJE_NOMBRE,
  MENSAJE_RFC_FISICA,
  PATRON_CURP,
  PATRON_NOMBRE,
  PATRON_RFC_FISICA,
  privados,
} from './personas-comunes';
import { AVISO_NO_PUBLICO, CampoSeccion, ConfigSeccion } from './tipos';

const RFC_EMPLEADOR = '^[A-Za-z&Ññ]{3,4}[0-9]{6}[A-Za-z0-9]{0,3}$';

// Empleos de la pareja (lista anidada). Mismos campos que el modal del sistema viejo.
export const EMPLEOS_PAREJA: ConfigSeccion = {
  clave: 'pareja-empleos',
  titulo: 'Actividad laboral de la pareja',
  ayuda: [],
  columnas: [
    { campo: 'ambitoSectorId', titulo: 'Nivel' },
    { campo: 'nombre', titulo: 'Nombre' },
    { campo: 'cargo', titulo: 'Cargo / Puesto' },
    { campo: 'fechaIngreso', titulo: 'Fecha de ingreso' },
  ],
  campos: [
    {
      nombre: 'ambitoSectorId',
      etiqueta: 'Actividad laboral: *',
      tipo: 'select',
      requerido: true,
      catalogo: 'ambitosSectores',
    },
    {
      nombre: 'regimenFiscalId',
      etiqueta: 'Tipo de empleador: *',
      tipo: 'select',
      requerido: true,
      catalogo: 'regimenesFiscales',
      visibleSi: { campo: 'ambitoSectorId', valores: [2, 3] },
    },
  ],
  grupos: [
    {
      titulo: 'Sector privado / otro',
      visibleSi: { campo: 'ambitoSectorId', valores: [2, 3] },
      campos: [
        {
          nombre: 'nombreEmpresa',
          etiqueta: 'Nombre de la empresa, sociedad o asociación: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. DESARROLLO S.A. DE C.V.',
        },
        {
          nombre: 'puesto',
          etiqueta: 'Empleo o cargo: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. ANALISTA DE SISTEMAS',
        },
        {
          nombre: 'rfc',
          etiqueta: 'RFC (obligatorio si es persona moral):',
          tipo: 'texto',
          maxLength: 13,
          patron: RFC_EMPLEADOR,
          mensajePatron: 'Captura el RFC del empleador (12 caracteres si es persona moral).',
          placeholder: 'P. EJ. XXX010101XXX',
        },
        {
          nombre: 'sectorId',
          etiqueta: 'Sector al que pertenece: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'sectores',
        },
        {
          nombre: 'especifiqueOtroSector',
          etiqueta: 'Especifique otro sector: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. SECTOR PETROLERO',
          visibleSi: { campo: 'sectorId', valores: [17] },
        },
        {
          nombre: 'respuestaProveedorId',
          etiqueta: '¿Es proveedor o contratista de gobierno? *',
          tipo: 'select',
          requerido: true,
          catalogo: 'respuestas',
        },
      ],
    },
    {
      titulo: 'Sector público',
      visibleSi: { campo: 'ambitoSectorId', valores: [1] },
      campos: [
        {
          nombre: 'entePublico',
          etiqueta: 'Nombre del ente público: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. SECRETARÍA DE EDUCACIÓN',
        },
        {
          nombre: 'areaAdscripcion',
          etiqueta: 'Área de adscripción: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. DESARROLLO DE TECNOLOGÍA',
        },
        {
          nombre: 'cargoComision',
          etiqueta: 'Empleo, cargo o comisión: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. ANALISTA DE SISTEMAS',
        },
        {
          nombre: 'funcionPricipal',
          etiqueta: 'Especifique función principal: *',
          tipo: 'textarea',
          requerido: true,
          maxLength: 2000,
          ancho: 'completo',
          placeholder: 'P. EJ. DESARROLLO DE SISTEMAS DE INFORMACIÓN',
        },
      ],
    },
    {
      visibleSi: { campo: 'ambitoSectorId', valores: [1, 2, 3] },
      campos: [
        {
          nombre: 'salarioMensualNeto',
          etiqueta: 'Salario mensual neto: *',
          tipo: 'numero',
          requerido: true,
          maxLength: 9,
          placeholder: 'P. EJ. 10000',
        },
        {
          nombre: 'fechaIngreso',
          etiqueta: 'Fecha de ingreso al empleo: *',
          tipo: 'fecha',
          requerido: true,
        },
      ],
    },
  ],
};

const DOMICILIO_NO_HABITA = [{ campo: 'respuestaDomicilioId', valores: [2] }];

const CAMPOS_PAREJA: CampoSeccion[] = privados([
  {
    nombre: 'nombre',
    etiqueta: 'Nombre (s): *',
    tipo: 'texto',
    requerido: true,
    maxLength: 48,
    patron: PATRON_NOMBRE,
    mensajePatron: MENSAJE_NOMBRE,
    placeholder: 'P. EJ. CARLOS',
  },
  {
    nombre: 'primerApellido',
    etiqueta: 'Primer apellido: *',
    tipo: 'texto',
    requerido: true,
    maxLength: 48,
    patron: PATRON_NOMBRE,
    mensajePatron: MENSAJE_NOMBRE,
    placeholder: 'P. EJ. PÉREZ',
  },
  {
    nombre: 'segundoApellido',
    etiqueta: 'Segundo apellido:',
    tipo: 'texto',
    maxLength: 48,
    patron: PATRON_NOMBRE,
    mensajePatron: MENSAJE_NOMBRE,
    placeholder: 'P. EJ. PÉREZ',
  },
  {
    nombre: 'fechaNacimiento',
    etiqueta: 'Fecha de nacimiento: *',
    tipo: 'fecha',
    requerido: true,
  },
  {
    nombre: 'rfcPareja',
    etiqueta: 'RFC: *',
    tipo: 'texto',
    requerido: true,
    maxLength: 13,
    patron: PATRON_RFC_FISICA,
    mensajePatron: MENSAJE_RFC_FISICA,
    placeholder: 'P. EJ. XAXX010101XXX',
  },
  {
    nombre: 'relacionId',
    etiqueta: 'Relación con el declarante: *',
    tipo: 'select',
    requerido: true,
    catalogo: 'relaciones',
  },
  {
    nombre: 'ciudadanoId',
    etiqueta: '¿Es ciudadano extranjero?: *',
    tipo: 'select',
    requerido: true,
    catalogo: 'ciudadanos',
  },
  {
    nombre: 'curp',
    etiqueta: 'CURP: *',
    tipo: 'texto',
    requerido: true,
    maxLength: 18,
    patron: PATRON_CURP,
    mensajePatron: MENSAJE_CURP,
    placeholder: 'P. EJ. XAXX010101XAXAXA01',
    visibleSi: { campo: 'ciudadanoId', valores: [1] },
  },
  {
    nombre: 'respuestaDependienteId',
    etiqueta: '¿Es dependiente económico?: *',
    tipo: 'select',
    requerido: true,
    catalogo: 'respuestas',
  },
  {
    nombre: 'respuestaDomicilioId',
    etiqueta: '¿Habita en el domicilio del declarante?: *',
    tipo: 'select',
    requerido: true,
    catalogo: 'respuestas',
  },
  {
    nombre: 'lugarResideId',
    etiqueta: 'Lugar donde reside: *',
    tipo: 'select',
    requerido: true,
    catalogo: 'lugaresReside',
    visibleSi: { campo: 'respuestaDomicilioId', valores: [2] },
  },
]);

export const PAREJA: ConfigSeccion = {
  clave: 'pareja',
  titulo: 'Datos de la pareja',
  aviso: AVISO_NO_PUBLICO,
  ayuda: [
    'Proporcionar los datos del cónyuge, concubina/concubinario, con quien tenga una relación de sociedad de convivencia o cualquier otro similar a los anteriores. Para llenar este rubro es necesario tener a la vista el acta de nacimiento del cónyuge o pareja, concubina/concubinario o sociedad de convivencia, o cualquier otro documento donde se incluya la información.',
    'Nombre(s), primer y segundo apellido. Escribir el nombre o nombres, así como los apellidos completos, sin abreviaturas, sin acentos, ni signos especiales. Si tiene un solo apellido, deberá colocarse en el espacio del primer apellido y dejar el espacio del segundo apellido en blanco.',
    'Fecha de nacimiento. Señalar la fecha de nacimiento de la pareja en el formato de día, mes y año.',
    'Registro Federal de Contribuyentes (RFC). Escribir los diez caracteres básicos con los tres caracteres de la homoclave.',
    'Relación con el declarante. Seleccionar el tipo de relación entre las siguientes opciones: cónyuge, concubina/concubinario/unión libre o sociedad de convivencia.',
    '¿Es ciudadano extranjero? Deberá responder sí o no, según el caso.',
    'Clave Única de Registro de Población (CURP). Anotar los dieciocho caracteres que integran la CURP. En caso de no contar con esta información, podrá consultarla en la dirección electrónica: https://www.gob.mx/curp/.',
    '¿Es dependiente económico? Si la manutención depende principalmente de los ingresos del declarante, señalará sí, en caso contrario señalará no.',
    'Habita en el domicilio del declarante. Indicar si la pareja habita en el domicilio del declarante.',
    'Lugar donde reside. En caso de que la pareja no viva en el domicilio del declarante, indicar si vive en México, en el extranjero o si se desconoce.',
    'Domicilio de la pareja. Seleccionar México y proporcionar los siguientes datos: calle, número exterior, número interior (si aplica), colonia o localidad, municipio o alcaldía, entidad federativa y código postal. En caso de seleccionar extranjero, proporcionar los siguientes datos: calle, número exterior, número interior (si aplica), ciudad/localidad, estado o provincia, país y código postal.',
    'Actividad laboral. Indicar si el cónyuge, concubina/concubinario o sociedad de convivencia se encuentra trabajando actualmente, seleccionando alguno de los siguientes campos: privado, público, otro (especificar). Sector público: nivel / orden de gobierno, ámbito público, nombre del ente público (ente al cual se encuentra adscrita la plaza), área de adscripción (unidad administrativa en la que está adscrito o adscrita), empleo, cargo o comisión (como se establece en su recibo de nómina, nombramiento, contrato u oficio de comisión), función principal que desempeña su pareja, salario neto (cantidad final que percibe después de todas las retenciones; se obtiene restando al salario bruto las aportaciones de seguridad social y retenciones de impuestos establecidos según la ley mexicana) y fecha de ingreso al empleo. Sector privado / otro: nombre de la empresa, sociedad o asociación, empleo o cargo, RFC (12 dígitos de la empresa en que labora), fecha de ingreso al empleo, sector al que pertenece (en caso de señalar otro, especifique), salario neto y si es proveedor o contratista del gobierno.',
    'Aclaraciones / Observaciones. En este espacio podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
  campos: CAMPOS_PAREJA,
  grupos: [
    ...gruposDomicilio('Domicilio de la pareja', DOMICILIO_NO_HABITA, 'lugarResideId', true),
    {
      campos: privados([
        {
          nombre: 'observaciones',
          etiqueta: 'Aclaraciones / Observaciones:',
          tipo: 'textarea',
          maxLength: 2000,
          ancho: 'completo',
        },
      ]),
    },
  ],
  // Se capturan al editar la pareja ya guardada (ver notas del bloque: la pantalla de secciones
  // únicas todavía no pinta sublistas).
  subListas: [
    { clave: 'empleos', titulo: 'Actividad laboral de la pareja', config: EMPLEOS_PAREJA },
  ],
};
