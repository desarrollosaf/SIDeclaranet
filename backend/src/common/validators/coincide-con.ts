import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

/**
 * Valida que el campo sea igual a otro de la misma clase (confirmación de correo,
 * de contraseña…). Ej.: `@CoincideCon('password', { message: '…' })`.
 */
export function CoincideCon(
  propiedad: string,
  opciones?: ValidationOptions,
): PropertyDecorator {
  return (objeto: object, nombre: string | symbol) => {
    registerDecorator({
      name: 'coincideCon',
      target: objeto.constructor,
      propertyName: nombre as string,
      constraints: [propiedad],
      options: opciones,
      validator: {
        validate(valor: unknown, args: ValidationArguments): boolean {
          const [otra] = args.constraints as [string];
          return valor === (args.object as Record<string, unknown>)[otra];
        },
      },
    });
  };
}
