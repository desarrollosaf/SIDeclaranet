import type { SeccionClave } from '../declaracion/secciones.catalogo';
import { SECCIONES_ACLARACION } from '../declaraciones-pdf/aclaraciones';
import { CATALOGO } from '../declaraciones-pdf/eloquent/catalogo';

/**
 * Dónde guarda el sistema anterior la aclaración de cada sección (tabla `aclaraciones`,
 * polimórfica). Se reproduce igual para que el PDF, SIMCG y servidores-publicos la lean:
 * - datos generales: tipo App\Declaracion con el id de la declaración;
 * - el resto: tipo App\<Modelo> con el id del primer registro de la sección y, si la
 *   sección no tiene registros (y el sistema anterior lo permitía), con el id de la declaración.
 */
export interface DestinoAclaracion {
  /** Valor de aclaracionable_type ("App\\Vehiculo"). */
  tipo: string;
  /** Tabla de los registros de la sección; null = la declaración misma. */
  tabla: string | null;
  pk: string;
  soft: boolean;
  /** Columna con el id de la declaración y, si es polimórfica, su columna de tipo. */
  claveDeclaracion: string;
  tipoColumna?: string;
  tipoValor?: string;
  /** Sin registros se guarda con el id de la declaración (respaldo del sistema anterior). */
  conRespaldo: boolean;
  /** Clave del arreglo $aclaraciones del PDF. */
  clavePdf: string;
}

// Clave de sección (rutas y API) → clave del PDF del sistema anterior.
const CLAVE_PDF: Record<SeccionClave, string> = {
  'datos-generales': 'DATOS GENERALES',
  domicilio: 'DOMICILIO DECLARANTE',
  'datos-curriculares': 'DATOS CURRICULARES',
  empleo: 'DATOS EMPLEO',
  'experiencia-laboral': 'EXPERIENCIA LABORAL',
  pareja: 'DATOS DE LA PAREJA',
  dependientes: 'DATOS DE LOS DEPENDIENTES',
  ingresos: 'INGRESOS NETOS',
  'fue-servidor-publico': 'TE DESEMPENASTE COMO SERVIDOR PUBLICO',
  'declaracion-fiscal': 'DECLARACION FISCAL',
  'bienes-inmuebles': 'BIENES INMUEBLES',
  vehiculos: 'VEHICULOS',
  'bienes-muebles': 'BIENES MUEBLES',
  inversiones: 'INVERSIONES, CUENTAS BANCARIAS',
  adeudos: 'ADEDUOS / PASIVOS',
  'prestamo-comodato': 'PRESTAMO O COMODATOS A TERCEROS',
  'participacion-empresas': 'PARTICIPACION ECONOMICA O FINANCIERA EN EMPRESAS',
  'toma-decisiones':
    'PARTICIPA EN LA TOMA DE DECISIONES DE ALGUNAS DE ESTAS INSTITUCIONES',
  'apoyos-publicos': 'APOYO O BENEFICIOS PUBLICOS',
  representacion: 'REPRESENTACION',
  'clientes-principales': 'CLIENTES PRINCIPALES',
  'beneficios-privados': 'BENEFICIOS PRIVADOS',
  fideicomisos: 'FIDEICOMISOS',
  donativos: 'DONATIVOS',
  'intereses-personales': 'INTERESES PERSONALES',
  'participacion-asociaciones': 'PARTICIPACIONES',
  viajes: 'VIAJES',
};

function resolver(clave: SeccionClave): DestinoAclaracion {
  const clavePdf = CLAVE_PDF[clave];
  const seccion = SECCIONES_ACLARACION.find((s) => s.clave === clavePdf);
  if (!seccion) throw new Error(`Sección de aclaración sin PDF: ${clave}`);
  const relacionNombre = seccion.relacion ?? seccion.directa?.[0];
  if (relacionNombre === 'aclaraciones') {
    return {
      tipo: 'App\\Declaracion',
      tabla: null,
      pk: 'id',
      soft: false,
      claveDeclaracion: 'id',
      conRespaldo: false,
      clavePdf,
    };
  }
  const relacion = relacionNombre
    ? CATALOGO['Declaracion'].relaciones[relacionNombre]
    : undefined;
  const destino = relacion ? CATALOGO[relacion.destino] : undefined;
  if (!relacion || !destino) {
    throw new Error(`Relación desconocida para la aclaración de ${clave}`);
  }
  return {
    tipo: `App\\${relacion.destino}`,
    tabla: destino.tabla,
    pk: destino.pk,
    soft: destino.soft,
    claveDeclaracion: relacion.claveDestino,
    tipoColumna: relacion.tipoColumna,
    tipoValor: relacion.tipoValor,
    conRespaldo: !!seccion.respaldo,
    clavePdf,
  };
}

export const DESTINOS_ACLARACION: Record<SeccionClave, DestinoAclaracion> =
  Object.fromEntries(
    (Object.keys(CLAVE_PDF) as SeccionClave[]).map((c) => [c, resolver(c)]),
  ) as Record<SeccionClave, DestinoAclaracion>;
