export type TipoCampo =
  | 'texto'
  | 'correo'
  | 'telefono'
  | 'numero'
  | 'moneda'
  | 'fecha'
  | 'select'
  | 'radio'
  | 'textarea'
  | 'calculado'
  | 'seccionTitulo';

/** Punto de la ayuda: texto o sublista del punto anterior (que a su vez puede tener sublistas). */
export type PuntoAyuda = string | (string | string[])[];

/** Condición sobre el valor de otro campo del mismo formulario. */
export interface CondicionVisible {
  campo: string;
  /** Se cumple si el valor del campo (comparado como texto) está en la lista. */
  valores?: (number | string | boolean)[];
  /** Se cumple si el valor del campo (comparado como texto) NO está en la lista (vacío cuenta como distinto). */
  distintoDe?: (number | string | boolean)[];
  /** Se cumple si el campo tiene valor (no vacío ni solo espacios). */
  noVacio?: boolean;
  /** Se cumple si el campo es un monto mayor que cero (vacío o 0 = no hay ingreso). */
  positivo?: boolean;
}

/** Evalúa una condición contra los valores actuales; si lleva varios criterios, todos deben cumplirse. */
export function cumpleCondicion(cond: CondicionVisible, valores: Record<string, unknown>): boolean {
  const actual = String(valores[cond.campo] ?? '').trim();
  if (cond.valores && !cond.valores.some((v) => String(v) === actual)) return false;
  if (cond.distintoDe && cond.distintoDe.some((v) => String(v) === actual)) return false;
  if (cond.noVacio && actual === '') return false;
  if (cond.positivo && !(Number(actual.replace(/,/g, '')) > 0)) return false;
  return true;
}

export interface OpcionFija {
  id: number | string;
  nombre: string;
}

export interface CampoSeccion {
  nombre: string;
  etiqueta: string;
  tipo: TipoCampo;
  requerido?: boolean;
  maxLength?: number;
  patron?: RegExp | string;
  mensajePatron?: string;
  /** Patrón que depende del valor de otro campo (además de `patron`); sin regla para ese valor no aplica. */
  patronSegun?: { campo: string; patrones: Record<number, { patron: RegExp; mensaje: string }> };
  /** Número entero: rango admitido, calculado al validar (p. ej. «hasta el año actual + 1»). */
  rango?: () => { min: number; max: number; mensaje: string };
  placeholder?: string;
  /** Texto en mayúsculas; por omisión sí en texto y textarea. */
  mayusculas?: boolean;
  ancho?: 'normal' | 'doble' | 'completo';
  /** Clave del catálogo (en `catalogos` de la sección) para select y radio. */
  catalogo?: string;
  /** Opciones fijas de un radio/select que no vienen del servidor (p. ej. SÍ / NO). */
  opciones?: OpcionFija[];
  /**
   * El select se recarga cuando cambia el campo padre y se limpia su valor.
   * `catalogo` es el nombre en GET /catalogos/:catalogo?padre=ID (lista blanca del backend).
   */
  dependiente?: { campo: string; catalogo: string };
  /** Si no se cumple (todas las condiciones, si son varias), el campo se oculta y se limpia. */
  visibleSi?: CondicionVisible | CondicionVisible[];
  /** Tipos de movimiento en los que el campo no aplica. */
  ocultoEnTipos?: number[];
  /** Tipos de movimiento en los que el campo sí aplica (en los demás se oculta). */
  soloEnTipos?: number[];
  /** Valor de solo lectura tomado de `fijos`. */
  fijo?: string;
  /** Dato no público (se resalta siempre). */
  privado?: boolean;
  /** Dato no público solo si se cumplen las condiciones (p. ej. titular distinto del declarante). */
  privadoSi?: CondicionVisible | CondicionVisible[];
  /** Valor inicial en altas (no al editar un registro ni al consultar). */
  valorInicial?: string | number;
  /** Radio que cambia sin pedir confirmación aunque oculte campos con datos (como en el sistema anterior). */
  sinConfirmar?: boolean;
  /** Etiqueta según el tipo de movimiento; si no hay una para el tipo, se usa `etiqueta`. */
  etiquetaPorTipo?: Partial<Record<number, string>>;
  /** Fecha: permite elegir días futuros (por omisión solo hasta hoy). */
  permitirFuturos?: boolean;
  /** Encabezado (`seccionTitulo`): renglón chico debajo, como «(Después de impuestos).» del viejo. */
  nota?: string;
  /** Encabezado principal (I, II, A, B, C): en el color de la marca, como el viejo. */
  destacado?: boolean;
  /** Monto que va junto a su encabezado: la etiqueta solo la leen los lectores de pantalla. */
  etiquetaOculta?: boolean;
  /** Monto en pesos enteros (sin centavos): `15,000`. */
  enteros?: boolean;
  /** Fecha: día mínimo (AAAA-MM-DD) según los valores actuales; null = sin tope. */
  fechaMinima?: (valores: Record<string, unknown>) => string | null;
  /** Fecha: día máximo (AAAA-MM-DD) según los valores actuales; null = hoy (o sin tope con futuros). */
  fechaMaxima?: (valores: Record<string, unknown>) => string | null;
  /** Para `calculado`: valor de solo lectura a partir de los demás valores. El servidor lo recalcula. */
  formula?: (valores: Record<string, unknown>) => number;
}

/** Bloque de campos con encabezado y visibilidad propios («Persona física», «En el extranjero»…). */
export interface GrupoCampos {
  titulo?: string;
  /** Aplica a todos los campos del grupo (se suma a su propio visibleSi). */
  visibleSi?: CondicionVisible | CondicionVisible[];
  campos: CampoSeccion[];
}

export interface ColumnaSeccion {
  campo: string;
  titulo: string;
}

/** Lista anidada dentro de un registro (p. ej. empleos de la pareja), con su propio CRUD. */
export interface SubListaSeccion {
  /** Segmento de la URL: .../secciones/:clave/:registroId/:clave */
  clave: string;
  titulo: string;
  config: ConfigSeccion;
}

export interface ConfigSeccion {
  clave: string;
  titulo: string;
  /** Texto bajo el título cuando no hay uno específico del tipo de movimiento. */
  subtitulo?: string;
  /** Subtítulo por tipo de movimiento (1 inicial, 2 reingreso, 3 modificación, 4 conclusión, 5 intereses). */
  subtituloPorTipo?: Partial<Record<number, string>>;
  /** Párrafo de instrucciones cuando no hay uno específico del tipo. */
  instrucciones?: string;
  instruccionesPorTipo?: Partial<Record<number, string>>;
  /**
   * Lista numerada de las instrucciones (como el viejo). Con `encabezadoLista`, ese texto y la lista
   * van antes del párrafo de instrucciones; sin él, la lista va después.
   */
  instruccionesLista?: string[];
  encabezadoLista?: string;
  /** Montos en una columna a la derecha con «$», como la hoja de ingresos del viejo. */
  montosEnColumna?: boolean;
  /** Textos del botón Ayuda; un arreglo dentro es la sublista del punto anterior (como el viejo). */
  ayuda: PuntoAyuda[];
  /**
   * Leyendas de una lista, tal cual el Declaranet anterior. «[Agregar]» y «[Ninguno]» se pintan
   * como botones. Sin ellas se usan textos genéricos con la misma forma.
   */
  leyendas?: {
    /** Renglón «Agregar» sin registros. */
    agregar?: string;
    /** Renglón «Ninguno» sin registros. */
    ninguno?: string;
    /** Renglón «Agregar» con registros guardados. */
    conRegistros?: string;
  };
  aviso?: string;
  /** Si se indica, las instrucciones y el aviso solo se ven cuando se cumplen estas condiciones. */
  textosSi?: CondicionVisible | CondicionVisible[];
  /** Resalta como no públicos todos los campos de la sección cuando se cumplen las condiciones (los que traen su propio `privadoSi` usan el suyo). */
  privadoSi?: CondicionVisible | CondicionVisible[];
  /** Campos sueltos (primero) y luego los `grupos`. Pueden usarse ambos. */
  campos: CampoSeccion[];
  grupos?: GrupoCampos[];
  /** Columnas de la lista en secciones múltiples. */
  columnas?: ColumnaSeccion[];
  /** Listas anidadas: se muestran al editar un registro ya guardado. */
  subListas?: SubListaSeccion[];
}

export const AVISO_NO_PUBLICO =
  'Los datos de terceros, siempre y cuando sean personas físicas, y los datos resaltados, no serán públicos.';

/** Subtítulo habitual de las secciones patrimoniales según el tipo de movimiento (del sistema viejo). */
export const SUBTITULO_PATRIMONIAL: Partial<Record<number, string>> = {
  1: 'A la fecha de ingreso',
  2: 'A la fecha de ingreso',
  3: 'Del 1 de enero al 31 de diciembre del año anterior',
  4: 'Situación actual',
  5: 'Situación actual',
};

/** Aplana campos sueltos y de grupos; la visibilidad del grupo se suma a la de cada campo. */
export function todosLosCampos(config: ConfigSeccion): CampoSeccion[] {
  const salida = [...config.campos];
  for (const grupo of config.grupos ?? []) {
    for (const campo of grupo.campos) {
      salida.push(
        grupo.visibleSi
          ? {
              ...campo,
              visibleSi: [...condiciones(grupo.visibleSi), ...condiciones(campo.visibleSi)],
            }
          : campo,
      );
    }
  }
  return salida;
}

/** Normaliza visibleSi (una condición, varias o ninguna) a una lista. */
export function condiciones(
  v: CondicionVisible | CondicionVisible[] | undefined,
): CondicionVisible[] {
  if (!v) return [];
  return Array.isArray(v) ? v : [v];
}

/** Valor por tipo de movimiento con respaldo al valor por omisión. */
export function textoPorTipo(
  porTipo: Partial<Record<number, string>> | undefined,
  porDefecto: string | undefined,
  tipo: number | null,
): string | undefined {
  return (tipo !== null ? porTipo?.[tipo] : undefined) ?? porDefecto;
}

/** Etiqueta del campo para el tipo de movimiento (la específica del tipo o, si no hay, la general). */
export function etiquetaDeCampo(campo: CampoSeccion, tipo: number | null): string {
  return textoPorTipo(campo.etiquetaPorTipo, campo.etiqueta, tipo) ?? campo.etiqueta;
}

/** Si el campo se resalta como no público con los valores actuales del formulario. */
export function esPrivado(
  campo: CampoSeccion,
  config: ConfigSeccion,
  valores: Record<string, unknown>,
): boolean {
  if (campo.privado) return true;
  const conds = condiciones(campo.privadoSi ?? config.privadoSi);
  return conds.length > 0 && conds.every((c) => cumpleCondicion(c, valores));
}
