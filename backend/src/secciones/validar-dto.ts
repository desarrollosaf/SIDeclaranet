import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

export const MENSAJE_BODY_INVALIDO = 'El cuerpo de la petición no es válido';

/**
 * Valida el body genérico de una sección con el DTO de su manejador: transforma, descarta
 * nada (rechaza campos desconocidos) y responde 400 con la lista de mensajes.
 */
export async function validarDto<T extends object>(
  clase: new () => T,
  body: unknown,
): Promise<T> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new BadRequestException(MENSAJE_BODY_INVALIDO);
  }
  const instancia = plainToInstance(clase, body);
  const errores = await validate(instancia, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  if (errores.length > 0) {
    const mensajes = errores.flatMap((e) => Object.values(e.constraints ?? {}));
    throw new BadRequestException(mensajes);
  }
  return instancia;
}
