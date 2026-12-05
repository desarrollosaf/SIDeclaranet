export type TipoCampo =
  'texto' | 'correo' | 'telefono' | 'numero' | 'fecha' | 'select' | 'textarea';

export interface CampoSeccion {
  nombre: string;
  etiqueta: string;
  tipo: TipoCampo;
  requerido?: boolean;
  maxLength?: number;
  patron?: RegExp | string;
  mensajePatron?: string;
  placeholder?: string;
  /** Texto en mayúsculas; por omisión sí en texto y textarea. */
  mayusculas?: boolean;
  ancho?: 'normal' | 'doble' | 'completo';
  /** Clave del catálogo (en `catalogos` de la sección) para los select. */
  catalogo?: string;
  /** El select se recarga cuando cambia el campo padre y se limpia su valor. */
  dependiente?: { campo: string; url: 'municipios' };
  /** Si no se cumple, el campo se oculta y se limpia. */
  visibleSi?: { campo: string; valores: (number | string)[] };
  /** Tipos de movimiento en los que el campo no aplica. */
  ocultoEnTipos?: number[];
  /** Valor de solo lectura tomado de `fijos`. */
  fijo?: string;
  /** Dato no público (se resalta). */
  privado?: boolean;
}

export interface ColumnaSeccion {
  campo: string;
  titulo: string;
}

export interface ConfigSeccion {
  clave: string;
  titulo: string;
  ayuda: string[];
  aviso?: string;
  campos: CampoSeccion[];
  /** Columnas de la lista en secciones múltiples. */
  columnas?: ColumnaSeccion[];
}

export const AVISO_NO_PUBLICO =
  'Los datos de terceros, siempre y cuando sean personas físicas, y los datos resaltados, no serán públicos.';
