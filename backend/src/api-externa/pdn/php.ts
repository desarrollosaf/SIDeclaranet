// Reglas de PHP 7.4 que necesita la traducción literal de la API PDN del Declaranet anterior
// (declaracionesController.php). Sirven para que la salida sea idéntica, incluidas sus rarezas:
// comparaciones flojas (==), intval, concatenación, arreglos por valor y avisos (Notice) que en
// Laravel se vuelven error 500.

/** Aviso o advertencia de PHP: Laravel lo convierte en excepción y responde 500. */
export class ErrorPhp extends Error {}

/** Número de punto flotante de PHP (los enteros de PHP se guardan como number de JS). */
export class PhpFloat {
  constructor(readonly n: number) {}
}

/** Lo que el modelo sabe hacer para que prop() lo trate como objeto de Eloquent. */
export interface ObjetoPhp {
  propiedad(nombre: string): Valor;
}

/** Colección de Eloquent (resultado de hasMany/morphMany). */
export class Coleccion {
  constructor(readonly items: Valor[]) {}
}

export type Clave = string | number;
export type Valor =
  | null
  | boolean
  | number
  | string
  | PhpFloat
  | PhpArray
  | Coleccion
  | ObjetoPhp;

const esObjeto = (x: Valor): x is ObjetoPhp =>
  typeof x === 'object' &&
  x !== null &&
  typeof (x as ObjetoPhp).propiedad === 'function';

/** Normaliza una llave como PHP: "5" → 5, true → 1, null → "". */
export function normalizarClave(k: Valor): Clave {
  if (typeof k === 'number') return Math.trunc(k);
  if (typeof k === 'boolean') return k ? 1 : 0;
  if (k === null) return '';
  if (k instanceof PhpFloat) return Math.trunc(k.n);
  if (typeof k === 'string') {
    if (/^(0|-?[1-9][0-9]*)$/.test(k)) {
      const n = Number(k);
      if (Number.isSafeInteger(n)) return n;
    }
    return k;
  }
  throw new ErrorPhp('Illegal offset type');
}

/** Arreglo de PHP: mapa ordenado con semántica de valor (se copia al asignarlo). */
export class PhpArray {
  private readonly m = new Map<Clave, Valor>();
  private siguiente = 0;

  static de(pares: [Valor, Valor][]): PhpArray {
    const a = new PhpArray();
    for (const [k, v] of pares) a.poner(k, copia(v));
    return a;
  }

  static lista(valores: Valor[]): PhpArray {
    const a = new PhpArray();
    for (const v of valores) a.agregar(copia(v));
    return a;
  }

  poner(k: Valor, v: Valor): void {
    const c = normalizarClave(k);
    this.m.set(c, v);
    if (typeof c === 'number' && c >= this.siguiente) this.siguiente = c + 1;
  }

  agregar(v: Valor): void {
    this.m.set(this.siguiente, v);
    this.siguiente++;
  }

  tiene(k: Valor): boolean {
    return this.m.has(normalizarClave(k));
  }

  obtener(k: Valor): Valor {
    const c = normalizarClave(k);
    if (!this.m.has(c)) {
      throw new ErrorPhp(
        typeof c === 'number'
          ? `Undefined offset: ${c}`
          : `Undefined index: ${c}`,
      );
    }
    return this.m.get(c) as Valor;
  }

  /** Lectura sin aviso (para isset/empty). */
  obtenerSilencioso(k: Valor): Valor {
    return this.m.get(normalizarClave(k)) ?? null;
  }

  get tamano(): number {
    return this.m.size;
  }

  entradas(): [Clave, Valor][] {
    return [...this.m.entries()];
  }

  valores(): Valor[] {
    return [...this.m.values()];
  }

  /** true si las llaves son 0..n-1 en orden (json_encode lo escribe como lista). */
  esLista(): boolean {
    let i = 0;
    for (const k of this.m.keys()) {
      if (k !== i) return false;
      i++;
    }
    return true;
  }

  copia(): PhpArray {
    const a = new PhpArray();
    for (const [k, v] of this.m) a.m.set(k, copia(v));
    a.siguiente = this.siguiente;
    return a;
  }
}

/** Asignar en PHP copia los arreglos (los objetos se comparten). */
export function copia(v: Valor): Valor {
  return v instanceof PhpArray ? v.copia() : v;
}

// ---------------------------------------------------------------------------
// Variables de la función (PHP: alcance de función, persisten entre vueltas del foreach).

export class Variables {
  private readonly m = new Map<string, Valor>();

  leer(nombre: string): Valor {
    if (!this.m.has(nombre))
      throw new ErrorPhp(`Undefined variable: ${nombre}`);
    return this.m.get(nombre) as Valor;
  }

  /** Borra todas las variables menos las indicadas (ver armarResultados). */
  conservarSolo(nombres: readonly string[]): void {
    for (const nombre of this.m.keys()) {
      if (!nombres.includes(nombre)) this.m.delete(nombre);
    }
  }

  /** isset($x) */
  existe(nombre: string): boolean {
    return this.m.has(nombre) && this.m.get(nombre) !== null;
  }

  silencioso(nombre: string): Valor {
    return this.m.get(nombre) ?? null;
  }

  escribir(nombre: string, v: Valor): Valor {
    const c = copia(v);
    this.m.set(nombre, c);
    return c;
  }

  /** $x[k1][k2]... = v  (llave null = []) */
  escribirEn(nombre: string, claves: (Valor | undefined)[], v: Valor): Valor {
    const c = copia(v);
    let actual = this.m.get(nombre) ?? null;
    if (actual === null) {
      actual = new PhpArray();
      this.m.set(nombre, actual);
    } else if (!(actual instanceof PhpArray)) {
      throw new ErrorPhp(`Cannot use ${nombre} as array`);
    }
    let arr: PhpArray = actual;
    claves.forEach((k, i) => {
      const ultimo = i === claves.length - 1;
      if (ultimo) {
        if (k === undefined) arr.agregar(c);
        else arr.poner(k, c);
        return;
      }
      let hijo: Valor = k === undefined ? null : arr.obtenerSilencioso(k);
      if (hijo === null) {
        hijo = new PhpArray();
        if (k === undefined) arr.agregar(hijo);
        else arr.poner(k, hijo);
      } else if (!(hijo instanceof PhpArray)) {
        throw new ErrorPhp('Cannot use a scalar value as an array');
      }
      arr = hijo;
    });
    return c;
  }
}

// ---------------------------------------------------------------------------
// Acceso a propiedades y arreglos.

/** $obj->nombre (aviso si no es objeto). */
export function prop(obj: Valor, nombre: string): Valor {
  if (esObjeto(obj)) return obj.propiedad(nombre);
  if (obj instanceof Coleccion) {
    throw new ErrorPhp(
      `Property [${nombre}] does not exist on this collection instance.`,
    );
  }
  throw new ErrorPhp(`Trying to get property '${nombre}' of non-object`);
}

/** $arr[k] en lectura. */
export function dim(arr: Valor, k: Valor): Valor {
  if (arr instanceof PhpArray) return arr.obtener(k);
  if (arr === null)
    throw new ErrorPhp('Trying to access array offset on value of type null');
  throw new ErrorPhp('Cannot use object as array');
}

/** Lectura sin avisos para isset()/empty(): devuelve null si algo falta. */
export function silencioso(fn: () => Valor): Valor {
  try {
    return fn();
  } catch (e) {
    if (e instanceof ErrorPhp) return null;
    throw e;
  }
}

/** Versión de prop() para dentro de isset/empty: null si no es objeto. */
export function propQ(obj: Valor, nombre: string): Valor {
  return esObjeto(obj) ? obj.propiedad(nombre) : null;
}

export function dimQ(arr: Valor, k: Valor): Valor {
  return arr instanceof PhpArray ? arr.obtenerSilencioso(k) : null;
}

export const isset = (v: Valor): boolean => v !== null;

export const empty = (v: Valor): boolean => !verdadero(v);

// ---------------------------------------------------------------------------
// Conversiones.

/** Valor de verdad de PHP. */
export function verdadero(v: Valor): boolean {
  if (v === null) return false;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (v instanceof PhpFloat) return v.n !== 0;
  if (typeof v === 'string') return v !== '' && v !== '0';
  if (v instanceof PhpArray) return v.tamano > 0;
  return true;
}

const ESPACIOS = ' \t\n\r\v\f';

/** is_numeric() de PHP 7.4 para cadenas (sin espacios al final). */
function cadenaNumerica(s: string): number | null {
  let i = 0;
  while (i < s.length && ESPACIOS.includes(s[i])) i++;
  const resto = s.slice(i);
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(resto)) return null;
  return Number(resto);
}

/** Número al inicio de la cadena (como PHP al comparar o sumar con cadenas no numéricas). */
function prefijoNumerico(s: string): number {
  let i = 0;
  while (i < s.length && ESPACIOS.includes(s[i])) i++;
  const m = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?/.exec(s.slice(i));
  return m ? Number(m[0]) : 0;
}

// PHP_INT_MAX (en JS se redondea a 2^63; los montos reales están muy por debajo).
const MAX_LONG = 2 ** 63;

/** intval() de PHP 7.4 (64 bits). */
export function intval(v: Valor): number {
  if (v === null) return 0;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'number') return v;
  if (v instanceof PhpFloat) return dvalALong(v.n);
  if (typeof v === 'string') {
    let i = 0;
    while (i < v.length && ESPACIOS.includes(v[i])) i++;
    const resto = v.slice(i);
    const m = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?/.exec(resto);
    if (!m) return 0;
    const txt = m[0];
    if (/^[+-]?\d+$/.test(txt)) {
      // Entero: se satura en los límites de 64 bits (strtol).
      const n = Number(txt);
      if (n >= MAX_LONG) return MAX_LONG;
      if (n <= -MAX_LONG) return -MAX_LONG;
      return n === 0 ? 0 : n;
    }
    // Con punto o exponente: PHP lo lee como double y lo trunca.
    return dvalALong(Number(txt));
  }
  if (v instanceof PhpArray) return v.tamano > 0 ? 1 : 0;
  return 1;
}

function dvalALong(d: number): number {
  if (!Number.isFinite(d)) return 0;
  const t = Math.trunc(d);
  if (Math.abs(t) < 2 ** 63) return t === 0 ? 0 : t;
  // Fuera de rango: aritmética modular de PHP 7 (64 bits).
  const dos64 = 2n ** 64n;
  let b = BigInt(t) % dos64;
  if (b < 0n) b += dos64;
  if (b >= 2n ** 63n) b -= dos64;
  return Number(b);
}

/** strval() / conversión a cadena de PHP. */
export function cadena(v: Valor): string {
  if (v === null) return '';
  if (typeof v === 'boolean') return v ? '1' : '';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return v;
  if (v instanceof PhpFloat) return flotanteATexto(v.n, 14);
  if (v instanceof PhpArray) throw new ErrorPhp('Array to string conversion');
  throw new ErrorPhp('Object could not be converted to string');
}

/** Formato %.{precision}G de PHP (precision=14 al convertir a cadena). */
function flotanteATexto(n: number, precision: number): string {
  if (Number.isNaN(n)) return 'NAN';
  if (!Number.isFinite(n)) return n > 0 ? 'INF' : '-INF';
  if (n === 0) return Object.is(n, -0) ? '-0' : '0';
  const exp = Math.floor(
    Math.log10(Math.abs(Number(n.toPrecision(precision)))),
  );
  if (exp < -4 || exp >= precision) {
    const [m, e] = n.toExponential(precision - 1).split('e');
    const mant = m.includes('.')
      ? m.replace(/0+$/, '').replace(/\.$/, '.0')
      : `${m}.0`;
    const ee = Number(e);
    return `${mant}E${ee < 0 ? '-' : '+'}${Math.abs(ee)}`;
  }
  const t = n.toPrecision(precision);
  return t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t;
}

export const strval = cadena;

/** $a . $b */
export function concat(a: Valor, b: Valor): string {
  return cadena(a) + cadena(b);
}

function aNumero(v: Valor): number {
  if (v === null) return 0;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'number') return v;
  if (v instanceof PhpFloat) return v.n;
  if (typeof v === 'string') return cadenaNumerica(v) ?? prefijoNumerico(v);
  throw new ErrorPhp('Unsupported operand types');
}

const esNumero = (v: Valor) => typeof v === 'number' || v instanceof PhpFloat;

/** Comparación de PHP 7.4 (<=>) entre escalares. */
export function comparar(a: Valor, b: Valor): number {
  const signo = (x: number) => (x < 0 ? -1 : x > 0 ? 1 : 0);
  if (typeof a === 'string' && typeof b === 'string') {
    const na = cadenaNumerica(a);
    const nb = cadenaNumerica(b);
    if (na !== null && nb !== null) return signo(na - nb);
    return a < b ? -1 : a > b ? 1 : 0;
  }
  if (
    typeof a === 'boolean' ||
    typeof b === 'boolean' ||
    a === null ||
    b === null
  ) {
    if (a === null && typeof b === 'string') return b === '' ? 0 : -1;
    if (b === null && typeof a === 'string') return a === '' ? 0 : 1;
    return Number(verdadero(a)) - Number(verdadero(b));
  }
  if (
    (esNumero(a) || typeof a === 'string') &&
    (esNumero(b) || typeof b === 'string')
  ) {
    return signo(aNumero(a) - aNumero(b));
  }
  if (a instanceof PhpArray && b instanceof PhpArray) {
    if (a.tamano !== b.tamano) return signo(a.tamano - b.tamano);
    for (const [k, v] of a.entradas()) {
      if (!b.tiene(k)) return 1;
      const c = comparar(v, b.obtener(k));
      if (c !== 0) return c;
    }
    return 0;
  }
  if (a instanceof PhpArray) return 1;
  if (b instanceof PhpArray) return -1;
  if (a === b) return 0;
  throw new ErrorPhp('Object of class could not be converted to int');
}

/** == de PHP 7.4 */
export function igual(a: Valor, b: Valor): boolean {
  if (a === null && b === null) return true;
  if (typeof a === 'string' && typeof b === 'string') {
    const na = cadenaNumerica(a);
    const nb = cadenaNumerica(b);
    if (na !== null && nb !== null) return na === nb;
    return a === b;
  }
  if (a === null && typeof b === 'string') return b === '';
  if (b === null && typeof a === 'string') return a === '';
  if (
    typeof a === 'object' &&
    a !== null &&
    !(a instanceof PhpFloat) &&
    !(a instanceof PhpArray)
  ) {
    if (b === null || typeof b === 'boolean')
      return verdadero(a) === verdadero(b);
    return a === b;
  }
  if (
    typeof b === 'object' &&
    b !== null &&
    !(b instanceof PhpFloat) &&
    !(b instanceof PhpArray)
  ) {
    return igual(b, a);
  }
  if (a instanceof PhpArray || b instanceof PhpArray) {
    if (a instanceof PhpArray && b instanceof PhpArray) {
      if (a.tamano !== b.tamano) return false;
      return a
        .entradas()
        .every(([k, v]) => b.tiene(k) && igual(v, b.obtener(k)));
    }
    const otro = a instanceof PhpArray ? b : a;
    const arr = (a instanceof PhpArray ? a : b) as PhpArray;
    if (otro === null || typeof otro === 'boolean')
      return verdadero(arr) === verdadero(otro);
    return false;
  }
  return comparar(a, b) === 0;
}

export const distinto = (a: Valor, b: Valor) => !igual(a, b);

export function mul(a: Valor, b: Valor): Valor {
  const x = aNumero(a);
  const y = aNumero(b);
  const r = x * y;
  const enteros =
    (typeof a !== 'string'
      ? !(a instanceof PhpFloat)
      : Number.isInteger(x) && !/[.eE]/.test(a)) &&
    (typeof b !== 'string'
      ? !(b instanceof PhpFloat)
      : Number.isInteger(y) && !/[.eE]/.test(b));
  return enteros && Number.isSafeInteger(r) ? r : new PhpFloat(r);
}

export function neg(a: Valor): Valor {
  if (typeof a === 'number') return -a;
  if (a instanceof PhpFloat) return new PhpFloat(-a.n);
  return mul(a, -1);
}

/** count() de PHP 7.4: arreglos y colecciones; lo demás da advertencia. */
export function count(v: Valor): number {
  if (v instanceof PhpArray) return v.tamano;
  if (v instanceof Coleccion) return v.items.length;
  throw new ErrorPhp(
    'count(): Parameter must be an array or an object that implements Countable',
  );
}

/** explode() de PHP */
export function explode(sep: Valor, s: Valor): PhpArray {
  const d = cadena(sep);
  if (d === '') throw new ErrorPhp('explode(): Empty delimiter');
  return PhpArray.lista(cadena(s).split(d));
}

/** Lo que recorre un foreach: [llave, valor]. */
export function recorrer(v: Valor): [Valor, Valor][] {
  if (v instanceof PhpArray) return v.copia().entradas();
  if (v instanceof Coleccion) return v.items.map((x, i) => [i, x]);
  throw new ErrorPhp('Invalid argument supplied for foreach()');
}

// ---------------------------------------------------------------------------
// json_encode() de PHP sin opciones (lo que usa Laravel en las respuestas).

export interface Serializable {
  aJsonPhp(): Valor;
}

function escaparCadena(s: string): string {
  let r = '"';
  for (const ch of s) {
    const c = ch.codePointAt(0) as number;
    if (ch === '"') r += '\\"';
    else if (ch === '\\') r += '\\\\';
    else if (ch === '/') r += '\\/';
    else if (ch === '\b') r += '\\b';
    else if (ch === '\f') r += '\\f';
    else if (ch === '\n') r += '\\n';
    else if (ch === '\r') r += '\\r';
    else if (ch === '\t') r += '\\t';
    else if (c < 0x20) r += '\\u' + c.toString(16).padStart(4, '0');
    else if (c < 0x80) r += ch;
    else if (c > 0xffff) {
      const v = c - 0x10000;
      r +=
        '\\u' +
        (0xd800 + (v >> 10)).toString(16) +
        '\\u' +
        (0xdc00 + (v & 0x3ff)).toString(16);
    } else r += '\\u' + c.toString(16).padStart(4, '0');
  }
  return r + '"';
}

/** Flotante como lo escribe json_encode (serialize_precision = -1). */
function flotanteJson(n: number): string {
  if (!Number.isFinite(n))
    throw new ErrorPhp('Inf and NaN cannot be JSON encoded');
  if (Object.is(n, -0)) return '-0';
  const t = String(n);
  const m = /^(-?)(\d)(?:\.(\d+))?e([+-])(\d+)$/.exec(t);
  if (m) return `${m[1]}${m[2]}.${m[3] ?? '0'}e${m[4]}${m[5]}`;
  // JS usa notación normal hasta 1e21; PHP cambia a exponente desde 1e15 (precision 17).
  const abs = Math.abs(n);
  if (abs >= 1e15 && Number.isInteger(n) && t.replace('-', '').length > 15) {
    const e = n.toExponential();
    const mm = /^(-?)(\d)(?:\.(\d+))?e([+-])(\d+)$/.exec(e);
    if (mm) {
      const digitos = (mm[2] + (mm[3] ?? '')).replace(/0+$/, '');
      if (Number(mm[5]) >= 15 && digitos.length <= Number(mm[5]) + 1) {
        return `${mm[1]}${mm[2]}.${mm[3] ?? '0'}e${mm[4]}${mm[5]}`;
      }
    }
  }
  return t;
}

export function jsonPhp(v: Valor | Serializable): string {
  if (v === null) return 'null';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return escaparCadena(v);
  if (v instanceof PhpFloat) return flotanteJson(v.n);
  if (v instanceof PhpArray) {
    if (v.esLista()) return '[' + v.valores().map(jsonPhp).join(',') + ']';
    return (
      '{' +
      v
        .entradas()
        .map(([k, x]) => escaparCadena(String(k)) + ':' + jsonPhp(x))
        .join(',') +
      '}'
    );
  }
  if (v instanceof Coleccion) return '[' + v.items.map(jsonPhp).join(',') + ']';
  if (typeof (v as Serializable).aJsonPhp === 'function') {
    return jsonPhp((v as Serializable).aJsonPhp());
  }
  throw new ErrorPhp('Type is not supported');
}

// ---------------------------------------------------------------------------
// Carbon::parse($valor)->format($formato) con la zona de la app vieja (UTC).

const dos = (n: number) => String(n).padStart(2, '0');

export function carbonFormato(
  valor: Valor,
  formato: Valor,
  ahora = new Date(),
): string {
  const txt = cadena(valor).trim();
  let fecha: Date;
  if (txt === '' || txt.toLowerCase() === 'now') {
    fecha = ahora;
  } else {
    const m =
      /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(
        txt,
      );
    if (!m) throw new ErrorPhp(`Carbon no pudo leer la fecha: ${txt}`);
    const [, y, mo, d, h = '0', i = '0', s = '0'] = m;
    fecha = new Date(0);
    fecha.setUTCFullYear(Number(y), Number(mo) - 1, Number(d));
    fecha.setUTCHours(Number(h), Number(i), Number(s), 0);
  }
  const f = cadena(formato);
  let r = '';
  for (let k = 0; k < f.length; k++) {
    const c = f[k];
    if (c === '\\') {
      k++;
      if (k < f.length) r += f[k];
      continue;
    }
    const y = fecha.getUTCFullYear();
    switch (c) {
      case 'Y':
        r += (y < 0 ? '-' : '') + String(Math.abs(y)).padStart(4, '0');
        break;
      case 'm':
        r += dos(fecha.getUTCMonth() + 1);
        break;
      case 'd':
        r += dos(fecha.getUTCDate());
        break;
      case 'H':
        r += dos(fecha.getUTCHours());
        break;
      case 'i':
        r += dos(fecha.getUTCMinutes());
        break;
      case 's':
        r += dos(fecha.getUTCSeconds());
        break;
      default:
        if (/[a-zA-Z]/.test(c))
          throw new ErrorPhp(`Formato de fecha no soportado: ${c}`);
        r += c;
    }
  }
  return r;
}
