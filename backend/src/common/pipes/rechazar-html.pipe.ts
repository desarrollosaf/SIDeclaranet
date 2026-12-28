import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';

export const MENSAJE_HTML = 'No se permiten etiquetas HTML ni scripts.';

// Campos que no se revisan: las contraseñas pueden llevar cualquier carácter.
const CAMPOS_EXENTOS = new Set([
  'password',
  'confirmarpassword',
  'contrasena',
  'contraseña',
]);

// "<" seguido de letra, "/", "!" o "?" (etiqueta, cierre, comentario o instrucción).
const ETIQUETA = /<[a-z/!?]/i;
const ESQUEMA_SCRIPT = /javascript:/i;
// Caracteres de control, salvo salto de línea, retorno de carro y tabulador.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export function textoPeligroso(texto: string): boolean {
  return (
    ETIQUETA.test(texto) || ESQUEMA_SCRIPT.test(texto) || CONTROL.test(texto)
  );
}

const esObjetoPlano = (valor: unknown): valor is Record<string, unknown> => {
  if (typeof valor !== 'object' || valor === null) return false;
  const proto = Object.getPrototypeOf(valor) as unknown;
  return proto === Object.prototype || proto === null;
};

// Recorre strings anidados en objetos y arreglos. Los Buffer (archivos subidos) no se tocan.
function contienePeligro(valor: unknown, profundidad = 0): boolean {
  if (profundidad > 20) return true; // anidación absurda: se rechaza
  if (typeof valor === 'string') return textoPeligroso(valor);
  if (Array.isArray(valor)) {
    return valor.some((v) => contienePeligro(v, profundidad + 1));
  }
  if (esObjetoPlano(valor)) {
    return Object.entries(valor).some(
      ([clave, v]) =>
        !CAMPOS_EXENTOS.has(clave.toLowerCase()) &&
        contienePeligro(v, profundidad + 1),
    );
  }
  return false;
}

// Un DTO puede eximir campos propios de primer nivel sin eximir ese nombre en los demás.
type ConCamposExentos = { camposSinRevisarHtml?: readonly string[] };

const sinExentos = (valor: unknown, metadata: ArgumentMetadata): unknown => {
  const exentos = (metadata.metatype as ConCamposExentos | undefined)
    ?.camposSinRevisarHtml;
  if (!exentos || !esObjetoPlano(valor)) return valor;
  return Object.fromEntries(
    Object.entries(valor).filter(([clave]) => !exentos.includes(clave)),
  );
};

/**
 * Pipe global: rechaza con 400 cualquier body o query que traiga etiquetas HTML,
 * scripts o caracteres de control. Solo revisa body y query (no archivos subidos).
 */
@Injectable()
export class RechazarHtmlPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    if (metadata.type !== 'body' && metadata.type !== 'query') return value;
    if (contienePeligro(sinExentos(value, metadata))) {
      throw new BadRequestException(MENSAJE_HTML);
    }
    return value;
  }
}
