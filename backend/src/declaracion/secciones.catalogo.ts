import { TIPO_MOVIMIENTO } from './constantes';

export type SeccionClave =
  | 'datos-generales'
  | 'domicilio'
  | 'datos-curriculares'
  | 'empleo'
  | 'experiencia-laboral'
  | 'pareja'
  | 'dependientes'
  | 'ingresos'
  | 'fue-servidor-publico'
  | 'declaracion-fiscal'
  | 'bienes-inmuebles'
  | 'vehiculos'
  | 'bienes-muebles'
  | 'inversiones'
  | 'adeudos'
  | 'prestamo-comodato'
  | 'participacion-empresas'
  | 'toma-decisiones'
  | 'apoyos-publicos'
  | 'representacion'
  | 'clientes-principales'
  | 'beneficios-privados'
  | 'fideicomisos'
  | 'donativos'
  | 'intereses-personales'
  | 'participacion-asociaciones'
  | 'viajes';

export interface Seccion {
  clave: SeccionClave;
  nombre: string;
  grupo: 'patrimonial' | 'intereses';
  /** 'unico' = un solo registro por declaración; 'multiple' = lista de registros. */
  cardinalidad: 'unico' | 'multiple';
  /** Debe estar capturada (o marcada "ninguno") para poder enviar. */
  obligatoria: boolean;
  /** Solo aparece en la declaración completa (no en la reducida). */
  soloCompleta: boolean;
  /** Tipos de movimiento en los que la sección no aplica. */
  excluirEnTipos: readonly number[];
}

const sec = (
  clave: SeccionClave,
  nombre: string,
  grupo: Seccion['grupo'],
  cardinalidad: Seccion['cardinalidad'],
  extra: Partial<
    Pick<Seccion, 'obligatoria' | 'soloCompleta' | 'excluirEnTipos'>
  > = {},
): Seccion => ({
  clave,
  nombre,
  grupo,
  cardinalidad,
  obligatoria: false,
  soloCompleta: false,
  excluirEnTipos: [],
  ...extra,
});

// Las 27 secciones del Declaranet viejo, en el orden de su menú.
export const SECCIONES: readonly Seccion[] = [
  sec('datos-generales', 'Datos generales', 'patrimonial', 'unico', {
    obligatoria: true,
  }),
  sec('domicilio', 'Domicilio del declarante', 'patrimonial', 'unico', {
    obligatoria: true,
  }),
  sec('datos-curriculares', 'Datos curriculares', 'patrimonial', 'multiple'),
  sec('empleo', 'Datos del empleo, cargo o comisión', 'patrimonial', 'unico', {
    obligatoria: true,
  }),
  sec('experiencia-laboral', 'Experiencia laboral', 'patrimonial', 'multiple'),
  sec('pareja', 'Datos de la pareja', 'patrimonial', 'unico', {
    soloCompleta: true,
  }),
  sec(
    'dependientes',
    'Datos del dependiente económico',
    'patrimonial',
    'multiple',
    {
      soloCompleta: true,
    },
  ),
  sec('ingresos', 'Ingresos netos del declarante', 'patrimonial', 'unico', {
    obligatoria: true,
  }),
  sec(
    'fue-servidor-publico',
    '¿Te desempeñaste como servidor público el año anterior?',
    'patrimonial',
    'unico',
    { excluirEnTipos: [TIPO_MOVIMIENTO.MODIFICACION] },
  ),
  sec('declaracion-fiscal', 'Declaración fiscal', 'patrimonial', 'unico', {
    obligatoria: true,
  }),
  sec('bienes-inmuebles', 'Bienes inmuebles', 'patrimonial', 'multiple', {
    soloCompleta: true,
  }),
  sec('vehiculos', 'Vehículos', 'patrimonial', 'multiple', {
    soloCompleta: true,
  }),
  sec('bienes-muebles', 'Bienes muebles', 'patrimonial', 'multiple', {
    soloCompleta: true,
  }),
  sec(
    'inversiones',
    'Inversiones, cuentas bancarias y otro tipo de valores',
    'patrimonial',
    'multiple',
    {
      soloCompleta: true,
    },
  ),
  sec('adeudos', 'Adeudos y pasivos', 'patrimonial', 'multiple', {
    soloCompleta: true,
  }),
  sec(
    'prestamo-comodato',
    'Préstamo o comodato por terceros',
    'patrimonial',
    'multiple',
    {
      soloCompleta: true,
    },
  ),
  sec(
    'participacion-empresas',
    'Participación en empresas, sociedades o asociaciones',
    'intereses',
    'multiple',
  ),
  sec(
    'toma-decisiones',
    'Participación en la toma de decisiones de instituciones',
    'intereses',
    'multiple',
  ),
  sec(
    'apoyos-publicos',
    'Apoyos o beneficios públicos',
    'intereses',
    'multiple',
  ),
  sec('representacion', 'Representación', 'intereses', 'multiple'),
  sec('clientes-principales', 'Clientes principales', 'intereses', 'multiple'),
  sec('beneficios-privados', 'Beneficios privados', 'intereses', 'multiple'),
  sec('fideicomisos', 'Fideicomisos', 'intereses', 'multiple'),
  sec('donativos', 'Donativos', 'intereses', 'multiple'),
  sec('intereses-personales', 'Intereses personales', 'intereses', 'multiple'),
  sec(
    'participacion-asociaciones',
    'Participación en asociaciones',
    'intereses',
    'multiple',
  ),
  sec('viajes', 'Viajes financiados por terceros', 'intereses', 'multiple'),
];

export function buscarSeccion(clave: string): Seccion | undefined {
  return SECCIONES.find((s) => s.clave === clave);
}
