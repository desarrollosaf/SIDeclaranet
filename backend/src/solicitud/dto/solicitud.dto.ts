import { Transform } from 'class-transformer';
import { IsEmail, MaxLength } from 'class-validator';

const minusculas = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

/** Correo personal con el que el declarante pide el enlace de su declaración. */
export class SolicitudDto {
  @Transform(minusculas)
  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(191, { message: 'El correo es demasiado largo' })
  email!: string;
}
