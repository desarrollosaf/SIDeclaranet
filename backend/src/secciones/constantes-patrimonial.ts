// Constantes del bloque patrimonial (ids de catálogos y tipos polimórficos del sistema viejo).

// Tipo polimórfico (columnas *_type) de los registros que cuelgan de la declaración.
export const TIPO_DECLARACION = 'App\\Declaracion';
// Tipo polimórfico de los registros que cuelgan de "Datos del empleo" (otro empleo).
export const TIPO_DATO_EMPLEO = 'App\\DatoEmpleoDeclarante';
// Tipo polimórfico del domicilio de una experiencia laboral.
export const TIPO_EXPERIENCIA_LABORAL = 'App\\ExperienciaLaboral';

// niveles.id sin carrera ni área de conocimiento: primaria, secundaria y bachillerato.
export const NIVELES_SIN_CARRERA: readonly number[] = [1, 2, 3];
// estatus.id "cursando": todavía no hay documento ni fecha de obtención.
export const ESTATUS_CURSANDO = 1;

// respuestas.id
export const RESPUESTA_SI = 1;
export const RESPUESTA_NO = 2;

// ambitos_sectores.id
export const AMBITO_PUBLICO = 1;
export const AMBITO_PRIVADO = 2;
export const AMBITO_OTRO = 3;
// ambitos_sectores.id que el sistema viejo oculta en la experiencia laboral.
export const AMBITO_NO_DISPONIBLE = 4;

// regimen_fiscal.id persona física (el resto son personas morales).
export const REGIMEN_PERSONA_FISICA = 1;
// sectores.id "otro" (pide especificar el sector).
export const SECTOR_OTRO = 17;
// tipo_instrumentos.id "otro" (pide especificar el instrumento).
export const INSTRUMENTO_OTRO = 7;

// Empleo, cargo o comisión del declarante: nivel y ámbito fijos (estatal / legislativo).
export const NIVEL_GOBIERNO_EMPLEO = 2;
export const AMBITO_PUBLICO_EMPLEO = 2;
export const ENTE_PUBLICO_EMPLEO = 'PODER LEGISLATIVO DEL ESTADO DE MÉXICO';

// servidores_publicos.tipo_dependencia → texto del área de adscripción (como el sistema viejo).
export const AREAS_ADSCRIPCION: Record<number, string> = {
  1: 'Secretaría de Asuntos Parlamentarios',
  2: 'Órgano Superior de Fiscalización',
  3: 'Secretaría de Administración y Finanzas',
  4: 'Dirección General de Comunicación Social',
  5: 'Contraloría',
  6: 'Instituto de Estudios Legislativos',
  7: 'U. de Información',
  8: 'Legislatura',
};
