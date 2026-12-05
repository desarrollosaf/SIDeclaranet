import { AVISO_NO_PUBLICO, ConfigSeccion } from './tipos';

// ambitos_sectores.id 4: no se ofrece en la lista, pero conserva fechas y lugar (sin función principal).
const AMBITO_NO_DISPONIBLE = 4;
const RFC = '^[A-Za-zÑñ&]{3,4}[0-9]{6}[A-Za-z0-9]{3}$';

export const EXPERIENCIA_LABORAL: ConfigSeccion = {
  clave: 'experiencia-laboral',
  titulo: 'Experiencia laboral',
  subtitulo: '(ÚLTIMOS CINCO EMPLEOS)',
  aviso: AVISO_NO_PUBLICO,
  instrucciones:
    'Deberá proporcionar la información correspondiente a los últimos cinco empleos, cargos o comisiones que haya tenido (en caso de que cuente con ellos).',
  ayuda: [
    'Proporcionar información correspondiente a los últimos cinco empleos de experiencia laboral. Se llenará la información relativa a todos los encargos, empleos o comisiones públicos o privados que haya tenido.',
    'Ámbito / Sector en el que laboró. Señalar si el empleo que reporta corresponde al sector público, privado u otro. En caso de señalar otro deberá especificar el sector en el que laboró.',
    'Sector público. Nivel / Orden de gobierno: seleccionar el orden de gobierno en el que se encuentra: federal, estatal o municipal/alcaldía.',
    'Sector público. Ámbito público: señalar la naturaleza jurídica al que pertenece: Ejecutivo, Legislativo, Judicial u Órgano autónomo.',
    'Sector público. Nombre del ente público: señalar el ente público al cual se encontró adscrita la plaza.',
    'Sector público. Área de adscripción: especificar el nombre de la Unidad Administrativa u homóloga superior inmediata en la que estuvo adscrito (superior jerárquico).',
    'Sector público. Empleo, cargo o comisión: señalar el nombre del empleo, cargo o comisión que se estableció en su recibo de nómina, nombramiento, contrato u oficio de comisión.',
    'Especifique función principal. Señalar cuál es la función o actividad principal que desempeñó.',
    'Fecha de ingreso. Señalar la fecha en que inició empleo, cargo o comisión.',
    'Fecha de egreso. Señalar la fecha en que concluyó empleo, cargo o comisión.',
    'Lugar donde se ubica. Señalar en México o en el extranjero.',
    'Sector privado / Otro. Nombre de la empresa, sociedad o asociación: proporcionar el nombre de la empresa, sociedad o asociación en la que laboró.',
    'Sector privado / Otro. RFC: proporcionar los 12 dígitos de la empresa en que laboró.',
    'Sector privado / Otro. Área: proporcionar el nombre del área en la cual estaba adscrito (a).',
    'Sector privado / Otro. Puesto: proporcionar el nombre del puesto que desempeñó.',
    'Sector privado / Otro. Sector al que pertenece: elegir el sector al que pertenece la empresa, sociedad o asociación. En caso de señalar otros, especifique.',
    'Aclaraciones / Observaciones. En este espacio el declarante podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
  columnas: [
    { campo: 'ambitoSectorId', titulo: 'Ámbito / Sector' },
    { campo: 'nombre', titulo: 'Nombre' },
    { campo: 'cargoPuesto', titulo: 'Cargo / Puesto' },
    { campo: 'periodo', titulo: 'Periodo' },
  ],
  campos: [
    {
      nombre: 'ambitoSectorId',
      etiqueta: 'Ámbito / Sector en el que laboraste: *',
      tipo: 'select',
      requerido: true,
      catalogo: 'ambitosSectores',
      ancho: 'doble',
    },
  ],
  grupos: [
    {
      titulo: 'Sector público',
      visibleSi: { campo: 'ambitoSectorId', valores: [1] },
      campos: [
        {
          nombre: 'nivelOrdenGobiernoId',
          etiqueta: 'Nivel / Orden de gobierno: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'nivelesGobierno',
        },
        {
          nombre: 'ambitoPublicoId',
          etiqueta: 'Ámbito público: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'ambitosPublicos',
        },
        {
          nombre: 'entePublico',
          etiqueta: 'Nombre del ente público: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. DESARROLLO Y ACTUALIZACIÓN',
        },
        {
          nombre: 'areaAdscripcion',
          etiqueta: 'Área de adscripción: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. ANALISTA EN SISTEMAS',
        },
        {
          nombre: 'cargoComision',
          etiqueta: 'Empleo, cargo o comisión: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. ANALISTA EN SISTEMAS',
        },
      ],
    },
    {
      // "Otro" usa los mismos campos que el sector privado.
      titulo: 'Sector privado / otro',
      visibleSi: { campo: 'ambitoSectorId', valores: [2, 3] },
      campos: [
        {
          nombre: 'regimenFiscalId',
          etiqueta: 'Tipo de empleador: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'regimenesFiscales',
        },
        {
          nombre: 'nombreEmpresa',
          etiqueta: 'Nombre del empleador (empresa, sociedad o asociación): *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. DESARROLLO S.A DE C.V.',
        },
        {
          nombre: 'rfc',
          etiqueta: 'RFC: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 13,
          patron: RFC,
          mensajePatron: 'Ingresa el RFC a 12 dígitos (persona moral) o 13 (persona física).',
          placeholder: 'P. EJ. XXX010101XAX',
        },
        {
          nombre: 'area',
          etiqueta: 'Área: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. DESARROLLO Y ACTUALIZACIÓN',
        },
        {
          nombre: 'puesto',
          etiqueta: 'Puesto: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. ANALISTA EN SISTEMAS',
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
          etiqueta: 'Especifique sector al que pertenece: *',
          tipo: 'textarea',
          requerido: true,
          maxLength: 255,
          ancho: 'completo',
          placeholder: 'P. EJ. PETROLERO',
          visibleSi: { campo: 'sectorId', valores: [17] },
        },
      ],
    },
    {
      // Como el viejo: fechas y lugar salen con cualquier ámbito elegido (también el 4); la función principal, solo en 1-3.
      visibleSi: { campo: 'ambitoSectorId', noVacio: true },
      campos: [
        {
          nombre: 'funcionPrincipal',
          etiqueta: 'Especifique función principal: *',
          tipo: 'textarea',
          requerido: true,
          maxLength: 1000,
          ancho: 'completo',
          placeholder: 'P. EJ. DESARROLLO DE SISTEMAS DE INFORMACIÓN',
          visibleSi: { campo: 'ambitoSectorId', distintoDe: [AMBITO_NO_DISPONIBLE] },
        },
        {
          nombre: 'fechaIngreso',
          etiqueta: 'Fecha de ingreso al puesto: *',
          tipo: 'fecha',
          requerido: true,
        },
        { nombre: 'fechaEgreso', etiqueta: 'Fecha de egreso: *', tipo: 'fecha', requerido: true },
        {
          nombre: 'lugaresUbicacionId',
          etiqueta: 'Lugar donde se ubica: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'lugaresUbicacion',
        },
      ],
    },
    {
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
