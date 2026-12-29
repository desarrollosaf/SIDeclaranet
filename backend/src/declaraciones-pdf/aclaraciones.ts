import type { AclaracionPropia } from '../aclaraciones/duenos-aclaracion';
import { Modelo, propiedad } from './blade/valores';
import type { Arbol } from './eloquent/tipos';

/**
 * Secciones de aclaraciones que arma ReporteDeclaracionController (openPDF y
 * openPDFPrivada son idénticos en esto). El orden y los textos de las claves son
 * los del sistema anterior; las plantillas preguntan por ellas con `$key == "..."`.
 */
export interface SeccionAclaracion {
  clave: string;
  /**
   * Relación de la declaración (en minúsculas) cuyos registros traen la aclaración.
   * Sin `respaldo` se lee por la relación (`aclaracionesDecl` del primer registro que la
   * tenga). Null: la aclaración cuelga directo de `directa`.
   */
  relacion: string | null;
  /** Ruta de relaciones (en minúsculas) hasta la aclaración misma. */
  directa?: string[];
  /**
   * Tipo (`App\X`) de las secciones que también admiten la aclaración con el id de la
   * declaración. Como ese número puede ser de otra, se resuelven con `aclaracionesPropias`.
   */
  respaldo?: string;
  /** Solo cuando la situación personal es 2, 5 o 6 (con pareja). */
  soloConPareja?: boolean;
  /** El apartado no se imprime si no hay aclaración (los demás dicen «No se registró»). */
  soloSiExiste?: boolean;
  /** La declaración fiscal tiene un texto fijo cuando la observación viene vacía. */
  declaracionFiscal?: boolean;
}

export const SECCIONES_ACLARACION: SeccionAclaracion[] = [
  { clave: 'DATOS GENERALES', relacion: null, directa: ['aclaraciones'] },
  {
    clave: 'DOMICILIO DECLARANTE',
    relacion: null,
    directa: ['domicilio', 'aclaraciones'],
  },
  {
    clave: 'DATOS CURRICULARES',
    relacion: 'datos_curriculares',
    respaldo: 'App\\DatoCurricular',
  },
  { clave: 'DATOS EMPLEO', relacion: 'datos_empleo_declarante' },
  {
    clave: 'EXPERIENCIA LABORAL',
    relacion: 'experiencias_laborales',
    respaldo: 'App\\ExperienciaLaboral',
  },
  { clave: 'DATOS DE LA PAREJA', relacion: 'pareja', soloConPareja: true },
  {
    clave: 'DATOS DE LOS DEPENDIENTES',
    relacion: 'dependienteeconomicos',
    respaldo: 'App\\DependienteEconomico',
  },
  { clave: 'INGRESOS NETOS', relacion: 'ingresos' },
  {
    clave: 'DECLARACION FISCAL',
    relacion: 'documentosat',
    respaldo: 'App\\DocumentoSat',
    declaracionFiscal: true,
  },
  {
    clave: 'BIENES INMUEBLES',
    relacion: 'bienes_inmuebles',
    respaldo: 'App\\BienInmueble',
  },
  { clave: 'VEHICULOS', relacion: 'vehiculos', respaldo: 'App\\Vehiculo' },
  {
    clave: 'BIENES MUEBLES',
    relacion: 'bienesmuebles',
    respaldo: 'App\\BienesMuebles',
  },
  {
    clave: 'INVERSIONES, CUENTAS BANCARIAS',
    relacion: 'inversiones_cuentas',
    respaldo: 'App\\InversionesDeclarante',
  },
  {
    clave: 'ADEDUOS / PASIVOS',
    relacion: 'adeudos_pasivos',
    respaldo: 'App\\AdeudosPasivos',
  },
  {
    clave: 'PRESTAMO O COMODATOS A TERCEROS',
    relacion: 'prestamoscomodato',
    respaldo: 'App\\PrestamoComodato',
  },
  // El viejo la agrega al final de las patrimoniales y solo cuando existe.
  {
    clave: 'TE DESEMPENASTE COMO SERVIDOR PUBLICO',
    relacion: 'fueservidorpublico',
    respaldo: 'App\\FueServidorPublico',
    soloSiExiste: true,
  },
  {
    clave: 'PARTICIPACION ECONOMICA O FINANCIERA EN EMPRESAS',
    relacion: 'participacion_empresas',
    respaldo: 'App\\ParticipacionEmpresa',
  },
  {
    clave:
      'PARTICIPA EN LA TOMA DE DECISIONES DE ALGUNAS DE ESTAS INSTITUCIONES',
    relacion: 'participacion',
    respaldo: 'App\\Participacion',
  },
  {
    clave: 'APOYO O BENEFICIOS PUBLICOS',
    relacion: 'apoyo_beneficio',
    respaldo: 'App\\ApoyoBeneficio',
  },
  {
    clave: 'REPRESENTACION',
    relacion: 'representacion',
    respaldo: 'App\\Representacion',
  },
  {
    clave: 'CLIENTES PRINCIPALES',
    relacion: 'clientes',
    respaldo: 'App\\Clientes',
  },
  {
    clave: 'BENEFICIOS PRIVADOS',
    relacion: 'beneficios_privados',
    respaldo: 'App\\BeneficioPrivado',
  },
  {
    clave: 'FIDEICOMISOS',
    relacion: 'fideicomisos',
    respaldo: 'App\\Fideicomiso',
  },
  { clave: 'DONATIVOS', relacion: 'donativos', respaldo: 'App\\Donativo' },
  {
    clave: 'INTERESES PERSONALES',
    relacion: 'intereses',
    respaldo: 'App\\InteresesPersonal',
  },
  {
    clave: 'PARTICIPACIONES',
    relacion: 'participaciones',
    respaldo: 'App\\ParticipacionDeclaracion',
  },
  { clave: 'VIAJES', relacion: 'viajes', respaldo: 'App\\Viajes' },
];

/** Secciones que la versión reducida (nivel bajo) no imprime ni aclara. */
export const CLAVES_SOLO_COMPLETA = [
  'BIENES INMUEBLES',
  'VEHICULOS',
  'BIENES MUEBLES',
  'INVERSIONES, CUENTAS BANCARIAS',
  'ADEDUOS / PASIVOS',
  'PRESTAMO O COMODATOS A TERCEROS',
];

const SITUACIONES_CON_PAREJA = [2, 5, 6];

/** Relaciones que hay que precargar para armar las aclaraciones. */
export function arbolAclaraciones(): Arbol {
  const arbol: Arbol = {};
  for (const s of SECCIONES_ACLARACION) {
    // Las de respaldo no salen del árbol: las trae `aclaracionesPropias`.
    if (s.relacion && !s.respaldo) arbol[s.relacion] = { aclaracionesdecl: {} };
    if (s.directa) {
      let nodo = arbol;
      for (const paso of s.directa) nodo = nodo[paso] ??= {};
    }
  }
  return arbol;
}

/** Aclaración del primer registro de la relación que tenga una (`aclaracionesDecl`). */
function deRelacion(declaracion: Modelo, relacion: string): Modelo | null {
  const valor = declaracion.relaciones.get(relacion);
  const registros = Array.isArray(valor) ? (valor as unknown[]) : [valor];
  for (const registro of registros) {
    const aclaracion = propiedad(registro, 'aclaracionesDecl');
    if (aclaracion instanceof Modelo) return aclaracion;
  }
  return null;
}

/** Aclaración que cuelga directo siguiendo una ruta de relaciones desde la declaración. */
function deRuta(declaracion: Modelo, ruta: string[]): Modelo | null {
  let actual: unknown = declaracion;
  for (const paso of ruta) actual = propiedad(actual, paso);
  return actual instanceof Modelo ? actual : null;
}

/**
 * Arma el arreglo $aclaraciones del controlador. `propias` trae, por clave, la aclaración
 * de las secciones con `respaldo` que es de esta declaración.
 */
export function armarAclaraciones(
  declaracion: Modelo,
  propias: Map<string, Pick<AclaracionPropia, 'observaciones'>>,
): Record<string, string | null> {
  const aclaraciones: Record<string, string | null> = {};
  for (const s of SECCIONES_ACLARACION) {
    if (!s.soloSiExiste) aclaraciones[s.clave] = null;
  }

  const situacion = Number(declaracion.atributos['situacion_personal_id']);

  for (const s of SECCIONES_ACLARACION) {
    if (!s.relacion && !s.directa) continue;
    if (s.soloConPareja && !SITUACIONES_CON_PAREJA.includes(situacion))
      continue;

    let observaciones: string | null;
    if (s.respaldo) {
      const propia = propias.get(s.clave);
      if (!propia) continue;
      observaciones = propia.observaciones;
    } else {
      const aclaracion = s.relacion
        ? deRelacion(declaracion, s.relacion)
        : deRuta(declaracion, s.directa ?? []);
      if (!aclaracion) continue;
      observaciones = aclaracion.atributos['observaciones'] as string | null;
    }
    aclaraciones[s.clave] =
      s.declaracionFiscal && (observaciones ?? '') === ''
        ? 'NO REALIZO MANIFESTACION ALGUNA, NO OBSTANTE SUBIO UN ARCHIVO EN PDF.'
        : observaciones;
  }
  return aclaraciones;
}
