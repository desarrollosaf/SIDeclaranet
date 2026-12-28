/** a***@dominio.com: confirma la cuenta sin exponer el correo completo. */
export function enmascararCorreo(email: string): string {
  const [usuario, dominio] = email.split('@');
  if (!dominio) return '***';
  return `${usuario.slice(0, 1)}***@${dominio}`;
}

// La arroba tal cual o codificada como en una URL.
const ARROBA = /@|%40/g;
// Lo que corta la parte local: espacios, comillas dobles y separadores de texto o de URL.
const FUERA_DE_USUARIO = /[\s<>()[\]{}",;:=/\\?&|`@]/;
const DE_DOMINIO = /[\p{L}\p{N}.-]/u;

/**
 * Cambia cada dirección del texto por su forma enmascarada (para los registros). Avanza
 * de arroba en arroba sin volver atrás, así que un texto grande o malicioso no lo atora.
 */
export function ocultarCorreos(texto: string): string {
  let salida = '';
  let copiado = 0;
  let limite = 0; // fin de la arroba anterior: no se retrocede más allá
  for (const arroba of texto.matchAll(ARROBA)) {
    const posicion = arroba.index;
    let inicio = posicion;
    while (inicio > limite && !FUERA_DE_USUARIO.test(texto[inicio - 1])) {
      inicio--;
    }
    // Una comilla simple inicial ('a@b.com') envuelve la dirección, no es parte de ella.
    while (inicio < posicion && texto[inicio] === "'") inicio++;
    const desdeDominio = posicion + arroba[0].length;
    let fin = desdeDominio;
    while (fin < texto.length && DE_DOMINIO.test(texto[fin])) fin++;
    limite = desdeDominio;

    const dominio = texto.slice(desdeDominio, fin);
    // Sin letras en el dominio no es un correo (p. ej. «paquete@1.2.3» en un stack).
    if (inicio === posicion || inicio < copiado || !/\p{L}/u.test(dominio)) {
      continue;
    }
    salida += `${texto.slice(copiado, inicio)}${texto[inicio]}***${arroba[0]}${dominio}`;
    copiado = fin;
    limite = fin;
  }
  return salida + texto.slice(copiado);
}
