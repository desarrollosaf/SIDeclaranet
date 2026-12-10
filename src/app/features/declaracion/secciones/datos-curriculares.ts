import { AVISO_NO_PUBLICO, ConfigSeccion } from './tipos';

// Como en el sistema viejo: primaria, secundaria y bachillerato no piden carrera; «cursando» no tiene documento.
const NIVELES_SIN_CARRERA = [1, 2, 3];
const ESTATUS_CURSANDO = 1;

export const DATOS_CURRICULARES: ConfigSeccion = {
  clave: 'datos-curriculares',
  titulo: 'Datos curriculares del declarante',
  aviso: AVISO_NO_PUBLICO,
  instrucciones:
    'Deberá proporcionar la información correspondiente al nivel máximo de estudios y documento que lo acredite.',
  ayuda: [
    'Nivel. Deberá elegir alguna de las siguientes opciones: primaria, secundaria, bachillerato, carrera técnica o comercial, licenciatura, especialidad, maestría o doctorado.',
    'Institución educativa. Escribir el nombre de la institución o escuela donde se realizaron los estudios.',
    'Carrera o área de conocimiento (Si aplica). Escribir el nombre de la carrera o de los estudios realizados.',
    'Estatus. Seleccionar si se encuentra cursando los estudios, si los finalizó o fueron interrumpidos.',
    'Documento obtenido. Señalar la opción que corresponda: boleta, certificado, constancia o título.',
    'Fecha de obtención del documento. Señalar la fecha que indica el documento obtenido.',
    'Lugar donde se ubica la institución educativa. Señalar si se ubica en México o en el extranjero.',
    'Aclaraciones / Observaciones. En este espacio el declarante podrá realizar las aclaraciones y precisiones que considere pertinentes respecto de alguno de los incisos de este apartado.',
  ],
  columnas: [
    { campo: 'nivelId', titulo: 'Nivel' },
    { campo: 'institucionEducativa', titulo: 'Institución educativa' },
    { campo: 'carreraArea', titulo: 'Carrera o área de conocimiento' },
    { campo: 'estatusId', titulo: 'Estatus' },
    { campo: 'documentoId', titulo: 'Documento obtenido' },
  ],
  campos: [
    { nombre: 'tituloGrado', etiqueta: 'ÚLTIMO GRADO DE ESTUDIOS', tipo: 'seccionTitulo' },
    {
      nombre: 'nivelId',
      etiqueta: 'Nivel: *',
      tipo: 'select',
      requerido: true,
      catalogo: 'niveles',
    },
    {
      nombre: 'institucionEducativa',
      etiqueta: 'Institución educativa: *',
      tipo: 'texto',
      requerido: true,
      maxLength: 255,
      placeholder: 'Universidad Autónoma del Estado de México',
    },
    {
      // Primaria, secundaria y bachillerato no tienen carrera (como el JS del viejo).
      nombre: 'carreraArea',
      etiqueta: 'Carrera o área de conocimiento: *',
      tipo: 'texto',
      requerido: true,
      maxLength: 255,
      placeholder: 'Licenciatura en Derecho',
      visibleSi: { campo: 'nivelId', distintoDe: NIVELES_SIN_CARRERA },
    },
    {
      nombre: 'estatusId',
      etiqueta: 'Estatus: *',
      tipo: 'select',
      requerido: true,
      catalogo: 'estatus',
    },
    {
      // Cursando (1) todavía no tiene documento ni fecha de obtención.
      nombre: 'documentoId',
      etiqueta: 'Documento obtenido: *',
      tipo: 'select',
      requerido: true,
      catalogo: 'documentos',
      visibleSi: { campo: 'estatusId', distintoDe: [ESTATUS_CURSANDO] },
    },
    {
      nombre: 'fechaDocumento',
      etiqueta: 'Fecha de obtención del documento: *',
      tipo: 'fecha',
      requerido: true,
      visibleSi: { campo: 'estatusId', distintoDe: [ESTATUS_CURSANDO] },
    },
    {
      nombre: 'lugarUbicacionId',
      etiqueta: 'Lugar donde se ubica: *',
      tipo: 'select',
      requerido: true,
      catalogo: 'lugaresUbicacion',
    },
    {
      nombre: 'observaciones',
      etiqueta: 'Aclaraciones / Observaciones:',
      tipo: 'textarea',
      maxLength: 1000,
      ancho: 'completo',
      privado: true,
    },
  ],
};
