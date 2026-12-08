import type { SeccionClave } from '../declaracion/secciones.catalogo';

// Tipos polimórficos del Declaranet viejo (columna <campo>_type).
export const TIPO_POLIMORFICO_DECLARACION = 'App\\Declaracion';
export const TIPO_POLIMORFICO_PAREJA = 'App\\DatosPareja';

/**
 * Cómo se liga un registro a la declaración:
 * - directa: columna declaracion_id.
 * - polimorfica: <campo>_type = 'App\Declaracion' y <campo>_id = id de la declaración.
 * - pareja: <campo>_type = 'App\DatosPareja' y <campo>_id = datos_parejas.id de la declaración.
 */
export type LigaEnvio =
  | { tipo: 'directa' }
  | { tipo: 'polimorfica'; campo: string }
  | { tipo: 'pareja'; campo: string };

export interface TablaEnvio {
  clave: SeccionClave | 'pareja-experiencia';
  tabla: string;
  liga: LigaEnvio;
  multiple: boolean;
  /** Tiene borrado lógico (deleted_at). */
  soft: boolean;
  grupo: 'patrimonial' | 'intereses';
  /** Columna del tipo de operación: casi todas usan tipo_operacion_id; unas pocas, el plural. */
  columnaOperacion: 'tipo_operacion_id' | 'tipo_operaciones_id';
}

// Tablas cuyo tipo de operación está en tipo_operaciones_id (así están en la base real y en
// sus modelos). datos_curriculares tiene las dos columnas; su modelo usa tipo_operacion_id.
export const TABLAS_OPERACION_PLURAL: ReadonlySet<string> = new Set([
  'vehiculos',
  'participacion_empresas',
  'representaciones',
]);

const directa: LigaEnvio = { tipo: 'directa' };
const morph = (campo: string): LigaEnvio => ({ tipo: 'polimorfica', campo });

const t = (
  clave: TablaEnvio['clave'],
  tabla: string,
  liga: LigaEnvio,
  multiple: boolean,
  soft: boolean,
  grupo: TablaEnvio['grupo'] = 'patrimonial',
): TablaEnvio => ({
  clave,
  tabla,
  liga,
  multiple,
  soft,
  grupo,
  columnaOperacion: TABLAS_OPERACION_PLURAL.has(tabla)
    ? 'tipo_operaciones_id'
    : 'tipo_operacion_id',
});

// Tablas de secciones de la base declaranet-v2 (MyISAM, sin llaves foráneas). Todas tienen
// `enviado` y el tipo de operación (ver columnaOperacion). datos-generales vive en `declaraciones` y declaracion-fiscal
// en `documento_sats`: no se marcan. Los nombres de tabla y columna salen solo de aquí.
export const TABLAS_ENVIO: readonly TablaEnvio[] = [
  t(
    'datos-curriculares',
    'datos_curriculares',
    morph('curricular'),
    true,
    true,
  ),
  t('domicilio', 'domicilios', morph('domiciliable'), false, false),
  t('empleo', 'dato_empleo_declarantes', directa, false, false),
  t(
    'experiencia-laboral',
    'experiencias_laborales',
    morph('experienciable'),
    true,
    true,
  ),
  t('pareja', 'datos_parejas', directa, false, true),
  t(
    'pareja-experiencia',
    'experiencias_laborales',
    { tipo: 'pareja', campo: 'experienciable' },
    true,
    true,
  ),
  t('dependientes', 'dependientes_economicos', directa, true, true),
  t('ingresos', 'ingresos_netos', directa, false, false),
  t('fue-servidor-publico', 'fue_servidor_publicos', directa, false, false),
  t('bienes-inmuebles', 'bienes_inmuebles', morph('inmuebleable'), true, false),
  t('vehiculos', 'vehiculos', morph('vehiculosable'), true, false),
  t('bienes-muebles', 'bienes_muebles', directa, true, true),
  t('inversiones', 'inversiones_cuentas', directa, true, false),
  t('adeudos', 'adeudos_pasivos', directa, true, false),
  t('prestamo-comodato', 'prestamo_comodatos', directa, true, true),
  t(
    'participacion-empresas',
    'participacion_empresas',
    directa,
    true,
    false,
    'intereses',
  ),
  t('toma-decisiones', 'participacions', directa, true, false, 'intereses'),
  t('apoyos-publicos', 'apoyo_beneficio', directa, true, false, 'intereses'),
  t('representacion', 'representaciones', directa, true, false, 'intereses'),
  t('clientes-principales', 'clientes', directa, true, false, 'intereses'),
  t(
    'beneficios-privados',
    'beneficios_privados',
    directa,
    true,
    true,
    'intereses',
  ),
  t('fideicomisos', 'fideicomisos', directa, true, true, 'intereses'),
  t('donativos', 'donativos', directa, true, true, 'intereses'),
  t(
    'intereses-personales',
    'intereses_personals',
    directa,
    true,
    true,
    'intereses',
  ),
  t(
    'participacion-asociaciones',
    'participacion_declaraciones',
    directa,
    true,
    false,
    'intereses',
  ),
  t('viajes', 'viajes', directa, true, true, 'intereses'),
];
