import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

// Piezas compartidas por los DTO del bloque intereses-b (beneficios privados, fideicomisos,
// donativos, intereses personales, participación en asociaciones y viajes).

export const MAXIMO_TEXTO = 255;
export const MAXIMO_OBSERVACIONES = 1000;
export const MAXIMO_MONTO = 999_999_999;

// RFC como los patrones del formulario viejo: persona física 4 letras + 6 dígitos + 0 a 3
// alfanuméricos (10 a 13 caracteres); persona moral 3 letras + 6 dígitos + 3 alfanuméricos.
export const RFC_FISICA = /^[A-ZÑ&]{4}\d{6}[A-Z0-9]{0,3}$/;
export const RFC_MORAL = /^[A-ZÑ&]{3}\d{6}[A-Z0-9]{3}$/;
export const MENSAJE_RFC_FISICA = 'Ingresa RFC a 10 o 13 caracteres';
export const MENSAJE_RFC_MORAL = 'Ingresa RFC a 12 caracteres';

// Id de catálogo regimen_fiscal: 1 persona física, 2 persona moral.
export const PERSONA_FISICA = 1;
export const PERSONA_MORAL = 2;

// Entero en el rango [min, max]; acepta "1234" y vacío = null.
export const Entero = (mensaje: string, min = 0, max = MAXIMO_MONTO) =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) => {
      if (value === null || value === undefined || value === '') return null;
      if (typeof value === 'string') {
        const limpio = value.replace(/[,\s]/g, '');
        return limpio === '' ? null : Number(limpio);
      }
      return value;
    }),
    IsInt({ message: mensaje }),
    Min(min, { message: mensaje }),
    Max(max, { message: mensaje }),
  );

// Nombres y apellidos: letras (con acentos), espacio y , . ' - de 2 a 48 caracteres, como el
// formulario viejo.
export const NOMBRE_PERSONA = /^[a-zA-ZÀ-ÿĀ-žŒœ∂ð ,.'-]{2,48}$/;
export const MENSAJE_NOMBRE = 'Solo letras, de 2 a 48 caracteres';

// CURP con los códigos de entidad del patrón viejo.
export const PATRON_CURP_INTERESES =
  /^[A-Z]{4}\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[HM](AS|BC|BS|CC|CL|CM|CS|CH|DF|DG|GT|GR|HG|JC|MC|MN|MS|NT|NL|OC|PL|QT|QR|SP|SL|SR|TC|TS|TL|VZ|YN|ZS|NE)[A-Z]{3}[0-9A-Z]\d$/;

/** true si la fecha ISO «AAAA-MM-DD» es posterior a hoy (hora local del servidor). */
export function esFechaFutura(fecha: string | null | undefined): boolean {
  if (!fecha) return false;
  const h = new Date();
  const hoy = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`;
  return fecha > hoy;
}
