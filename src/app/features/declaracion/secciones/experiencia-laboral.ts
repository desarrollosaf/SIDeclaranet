import { ConfigSeccion } from './tipos';
import { MENSAJE_RFC_AMBOS, PATRON_RFC_AMBOS } from './patrones';

// ambitos_sectores.id 4: no se ofrece en la lista, pero conserva fechas y lugar (sin función principal).
const AMBITO_NO_DISPONIBLE = 4;

export const EXPERIENCIA_LABORAL: ConfigSeccion = {
  clave: 'experiencia-laboral',
  titulo: 'Experiencia laboral',
  subtitulo: 'Últimos cinco empleos',
  instrucciones:
    'Deberá proporcionar la información correspondiente a los últimos cinco empleos, cargos o comisiones que haya tenido (en caso de que cuente con ellos).',
  leyendas: {
    agregar: 'Seleccione si desea registrar información de experiencia laboral.',
    ninguno: 'Seleccione si éste es su primer empleo.',
    conRegistros:
      'Seleccione si desea agregar otro registro de experiencia laboral; de lo contrario, vaya al siguiente apartado.',
  },
  ayuda: [
    'Proporcionar información correspondiente a los últimos cinco empleos de experiencia laboral. Se llenará la información relativa a todos los encargos, empleos o comisiones públicos o privados que haya tenido.',
    'Ámbito / Sector en el que laboró. Señalar si el empleo que reporta corresponde al sector público, privado u otro. En caso de señalar otro deberá especificar el sector en el que laboró.',
    [
      'Sector público',
      [
        'Nivel / Orden de gobierno. Seleccionar el orden de gobierno en el que se encuentra: federal, estatal o municipal/alcaldía.',
        'Ámbito público. Señalar la naturaleza jurídica al que pertenece: Ejecutivo, Legislativo, Judicial u Órgano autónomo.',
        'Nombre del ente público. Señalar el ente público al cual se encontró adscrita la plaza.',
        'Área de adscripción. Especificar el nombre de la Unidad Administrativa u homóloga superior inmediata en la que estuvo adscrito (superior jerárquico).',
        'Empleo, cargo o comisión. Señalar el nombre del empleo, cargo o comisión que se estableció en su recibo de nómina, nombramiento, contrato u oficio de comisión.',
        'Especifique función principal. Señalar cuál es la función o actividad principal que desempeñó.',
        'Fecha de ingreso. Señalar la fecha en que inició empleo, cargo o comisión.',
        'Fecha de egreso. Señalar la fecha en que concluyó empleo, cargo o comisión.',
        'Lugar donde se ubica. Señalar en México o en el extranjero.',
        'Aclaraciones / Observaciones. En este espacio el declarante podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
      ],
      'Sector privado / Otro.',
      [
        'Nombre de la empresa, sociedad o asociación. Proporcionar el nombre de la empresa, sociedad o asociación en la que laboró.',
        'RFC. Proporcionar los 12 dígitos de la empresa en que laboró.',
        'Área. Proporcionar el nombre del área en la cual estaba adscrito (a).',
        'Puesto. Proporcionar el nombre del puesto que desempeñó.',
        'Sector al que pertenece. Elegir el sector al que pertenece la empresa, sociedad o asociación. En caso de señalar otros, especifique.',
        'Fecha de ingreso al empleo. Señalar la fecha en que inició empleo, cargo o comisión.',
        'Fecha de egreso. Señalar la fecha en que concluyó empleo, cargo o comisión.',
        'Lugar donde se ubica. Señalar en México o en el extranjero.',
        'Aclaraciones / Observaciones. En este espacio el declarante podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
      ],
    ],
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
          placeholder: 'Dependencia Ejemplo',
        },
        {
          nombre: 'areaAdscripcion',
          etiqueta: 'Área de adscripción: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Área Ejemplo',
        },
        {
          nombre: 'cargoComision',
          etiqueta: 'Empleo, cargo o comisión: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Jefe de departamento',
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
          placeholder: 'Empresa Ejemplo, S.A. de C.V.',
        },
        {
          nombre: 'rfc',
          etiqueta: 'RFC: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 13,
          patron: PATRON_RFC_AMBOS,
          mensajePatron: MENSAJE_RFC_AMBOS,
          placeholder: 'GOLM850312AB1 o SIC150310QR5',
        },
        {
          nombre: 'area',
          etiqueta: 'Área: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Área Ejemplo',
        },
        {
          nombre: 'puesto',
          etiqueta: 'Puesto: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Gerente de ventas',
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
          placeholder: 'Energético',
          visibleSi: { campo: 'sectorId', valores: [17] },
        },
      ],
    },
    {
      titulo: 'Función, periodo y lugar',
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
          placeholder: 'Elaborar y pagar la nómina',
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
