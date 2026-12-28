import { BadRequestException } from '@nestjs/common';
import { constants, inflateSync } from 'node:zlib';
import type { ArchivoSubido } from '../common/archivo-subido';

export const MENSAJE_NO_ES_PDF = 'El archivo debe ser un PDF';
export const MENSAJE_PDF_INCOMPLETO =
  'El PDF está dañado o incompleto; vuelve a generarlo y súbelo de nuevo';
export const MENSAJE_PDF_ACTIVO =
  'El PDF trae código, acciones automáticas o archivos incrustados; sube el acuse tal como lo genera el SAT';

// Contenido que un acuse no necesita y que puede ejecutar algo al abrirlo.
const CONTENIDO_ACTIVO =
  /\/(JavaScript|JS|Launch|EmbeddedFile|RichMedia|XFA|SubmitForm|ImportData)(?![A-Za-z0-9])/;
// Un nombre PDF: «/» y todo hasta un espacio o delimitador.
// eslint-disable-next-line no-control-regex
const NOMBRE = /\/[^\u0000\t\n\f\r ()<>[\]{}/%]*/g;
const ESPACIOS = '\u0000\t\n\f\r ';
// Tope de lo que se descomprime por archivo (evita bombas de compresión).
const MAX_DESCOMPRIMIDO = 50 * 1024 * 1024;

const esEspacio = (c: string): boolean => c !== '' && ESPACIOS.includes(c);
const esDigito = (c: string): boolean => c >= '0' && c <= '9';

/** Los visores leen «/J#53» como «/JS»: se decodifica antes de revisar. */
const decodificarNombres = (texto: string): string =>
  texto.replace(NOMBRE, (nombre) =>
    nombre.replace(/#([0-9A-Fa-f]{2})/g, (_, hex: string) =>
      String.fromCharCode(parseInt(hex, 16)),
    ),
  );

function revisarActivo(texto: string): void {
  if (CONTENIDO_ACTIVO.test(decodificarNombres(texto))) {
    throw new BadRequestException(MENSAJE_PDF_ACTIVO);
  }
}

/** Posiciones de la palabra «obj» en cada encabezado «N G obj». */
function encabezadosDeObjeto(texto: string): number[] {
  const posiciones: number[] = [];
  for (let p = texto.indexOf('obj'); p >= 0; p = texto.indexOf('obj', p + 3)) {
    let i = p - 1;
    const retroceder = (es: (c: string) => boolean): boolean => {
      const desde = i;
      while (i >= 0 && es(texto[i])) i--;
      return i < desde;
    };
    if (
      retroceder(esEspacio) &&
      retroceder(esDigito) &&
      retroceder(esEspacio) &&
      retroceder(esDigito)
    ) {
      posiciones.push(p);
    }
  }
  return posiciones;
}

/** Donde empiezan los datos si tras «stream» hay salto de línea; -1 si no. */
function inicioDeDatos(texto: string, palabra: number): number {
  let i = palabra + 'stream'.length;
  // Algunos visores toleran espacios o un CR suelto: se toleran igual para no saltarse nada.
  while (texto[i] === ' ' || texto[i] === '\t') i++;
  if (texto[i] === '\r') return texto[i + 1] === '\n' ? i + 2 : i + 1;
  return texto[i] === '\n' ? i + 1 : -1;
}

/**
 * Sigue cadenas y comentarios para saber si un «stream» es de verdad: uno escrito dentro
 * de ellos no debe dejar sin revisar lo que viene después.
 */
function lectorDeSintaxis(texto: string) {
  let i = 0;
  let parentesis = 0;
  let comentario = false;
  let cierreDict = false;
  const leer = (hasta: number): { suelto: boolean; trasDict: boolean } => {
    for (; i < hasta; i++) {
      const c = texto[i];
      if (comentario) {
        comentario = c !== '\n' && c !== '\r';
      } else if (parentesis > 0) {
        if (c === '\\') i++;
        else if (c === '(') parentesis++;
        else if (c === ')') parentesis--;
      } else if (c === '%') {
        comentario = true;
      } else if (c === '>' && texto[i + 1] === '>') {
        cierreDict = true;
        i++;
      } else if (!esEspacio(c)) {
        cierreDict = false;
        if (c === '(') parentesis = 1;
      }
    }
    const suelto = !comentario && parentesis === 0;
    return { suelto, trasDict: suelto && cierreDict };
  };
  // Los datos de un stream no son sintaxis: se brincan.
  const saltar = (hasta: number): void => {
    i = hasta;
    cierreDict = false;
  };
  return { leer, saltar };
}

interface FlujoDeObjetos {
  dict: string;
  inicio: number;
  fin: number;
}

/**
 * Separa lo que es estructura (se revisa) del contenido de los streams (bytes casi siempre
 * comprimidos, donde «/JS» aparece por azar). Recorre el archivo en tiempo lineal.
 */
function separar(texto: string): {
  estructura: string;
  objetos: FlujoDeObjetos[];
} {
  const encabezados = encabezadosDeObjeto(texto);
  const { leer, saltar } = lectorDeSintaxis(texto);
  const partes: string[] = [];
  const objetos: FlujoDeObjetos[] = [];
  let copiado = 0;
  let previo = 0;
  let anteriores = 0; // encabezados antes del «stream» actual
  let siguiente = 0; // primer encabezado dentro de sus datos
  let fin = -1;

  for (
    let p = texto.indexOf('stream');
    p >= 0;
    p = texto.indexOf('stream', p + 1)
  ) {
    const inicio = inicioDeDatos(texto, p);
    if (inicio < 0 || p < previo) continue;
    let j = p - 1;
    while (j >= 0 && esEspacio(texto[j])) j--;
    const { suelto, trasDict } = leer(p);
    if (!trasDict && !(texto[j] === '>' && texto[j - 1] === '>')) continue;

    while (encabezados[anteriores] < p) anteriores++;
    const desde = Math.max(encabezados[anteriores - 1] ?? 0, previo);
    const dict = decodificarNombres(texto.slice(desde, p));
    previo = inicio;
    if (fin < inicio) {
      fin = texto.indexOf('endstream', inicio);
      if (fin < 0) fin = texto.length;
    }
    if (/\/Type\s*\/ObjStm(?![A-Za-z0-9])/.test(dict)) {
      objetos.push({ dict, inicio, fin });
    }
    while (encabezados[siguiente] < inicio) siguiente++;
    // Con un objeto en claro dentro (alcanzable por la xref) no se omite: se revisa todo.
    if (suelto && !(encabezados[siguiente] < fin)) {
      partes.push(texto.slice(copiado, inicio));
      copiado = previo = fin;
      saltar(fin);
    }
  }
  partes.push(texto.slice(copiado));
  return { estructura: partes.join('\n'), objetos };
}

/**
 * Revisa los objetos guardados comprimidos (ObjStm). Si no se pueden leer se rechaza, salvo
 * en un PDF cifrado; aun así se intenta, porque basta escribir «/Encrypt» para fingirlo.
 */
function revisarObjetos(
  texto: string,
  objetos: FlujoDeObjetos[],
  cifrado: boolean,
): void {
  let disponible = MAX_DESCOMPRIMIDO;
  const ilegible = () => new BadRequestException(MENSAJE_PDF_INCOMPLETO);
  for (const { dict, inicio, fin } of objetos) {
    let contenido = texto.slice(inicio, fin);
    // También cuenta lo leído: miles de streams encimados no deben copiarse sin límite.
    disponible -= contenido.length;
    if (disponible < 0) throw ilegible();
    const filtros = dict.match(/\/Filter(?![A-Za-z0-9])/g)?.length ?? 0;
    if (filtros > 0) {
      const soloFlate =
        /\/Filter\s*(\/(FlateDecode|Fl)(?![A-Za-z0-9])|\[\s*\/(FlateDecode|Fl)\s*\])/;
      const predictor = /\/Predictor\s+(\d+)/.exec(dict);
      if (
        filtros > 1 ||
        !soloFlate.test(dict) ||
        Number(predictor?.[1] ?? 1) > 1 ||
        /\/DecodeParms\s*\d/.test(dict) || // referencia: no se sabe qué trae
        disponible === 0
      ) {
        if (cifrado && disponible > 0) continue;
        throw ilegible();
      }
      try {
        contenido = inflateSync(Buffer.from(contenido, 'latin1'), {
          finishFlush: constants.Z_SYNC_FLUSH,
          maxOutputLength: disponible,
        }).toString('latin1');
      } catch (error) {
        const excedido =
          (error as { code?: string }).code === 'ERR_BUFFER_TOO_LARGE';
        if (cifrado && !excedido) continue;
        throw ilegible();
      }
      disponible -= contenido.length;
    }
    revisarActivo(contenido);
  }
}

/**
 * Estándar de archivos subidos (acuse fiscal y aclaraciones): solo PDF de verdad (por su
 * contenido, no por la extensión ni el tipo que manda el navegador), completo, sin contenido
 * activo y sin rebasar el tamaño máximo (ARCHIVOS_MAX_MB).
 */
export function validarPdf(archivo: ArchivoSubido, maxMb: number): void {
  if (archivo.size === 0 || archivo.buffer.length === 0) {
    throw new BadRequestException(MENSAJE_NO_ES_PDF);
  }
  if (archivo.size > maxMb * 1024 * 1024) {
    throw new BadRequestException(
      `El archivo no debe pesar más de ${maxMb} MB`,
    );
  }
  if (archivo.buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw new BadRequestException(MENSAJE_NO_ES_PDF);
  }
  // Un PDF termina en %%EOF (se tolera basura al final, como hacen los visores).
  const cola = archivo.buffer
    .subarray(Math.max(0, archivo.buffer.length - 2048))
    .toString('latin1');
  if (!cola.includes('%%EOF')) {
    throw new BadRequestException(MENSAJE_PDF_INCOMPLETO);
  }
  const texto = archivo.buffer.toString('latin1');
  const { estructura, objetos } = separar(texto);
  revisarActivo(estructura);
  revisarObjetos(
    texto,
    objetos,
    /\/Encrypt(?![A-Za-z0-9])/.test(decodificarNombres(estructura)),
  );
}
