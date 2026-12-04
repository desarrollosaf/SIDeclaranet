import { Transform } from 'class-transformer';
import {
  Equals,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  Min,
} from 'class-validator';
import { CoincideCon } from '../../common/validators/coincide-con';

// RFC de persona física sin homoclave: 4 letras y 6 dígitos (AAAA800101).
export const RFC_REGEX = /^[A-ZÑ&]{4}\d{6}$/;
export const HOMOCLAVE_REGEX = /^[A-Z0-9]{3}$/;
// CURP de 18 posiciones, con mes y día válidos.
export const CURP_REGEX =
  /^[A-Z]{4}\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[HMX][A-Z]{2}[A-Z]{3}[A-Z\d]\d$/;

const recortar = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const mayusculas = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;
const minusculas = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

const obligatorio = (campo: string) => ({
  message: `${campo} es obligatorio`,
});

/** Datos del formulario de registro de usuarios (autoalta del declarante). */
export class RegistroDto {
  @Transform(mayusculas)
  @Matches(RFC_REGEX, {
    message: 'El RFC debe tener 4 letras y 6 dígitos (sin homoclave)',
  })
  rfc!: string;

  @Transform(mayusculas)
  @Matches(HOMOCLAVE_REGEX, {
    message: 'La homoclave debe tener 3 caracteres (letras o números)',
  })
  homoclave!: string;

  @Transform(mayusculas)
  @Matches(CURP_REGEX, { message: 'La CURP no tiene un formato válido' })
  curp!: string;

  @Transform(recortar)
  @IsString(obligatorio('El nombre'))
  @IsNotEmpty(obligatorio('El nombre'))
  @MaxLength(191, { message: 'El nombre es demasiado largo' })
  nombre!: string;

  @Transform(recortar)
  @IsString(obligatorio('El primer apellido'))
  @IsNotEmpty(obligatorio('El primer apellido'))
  @MaxLength(191, { message: 'El primer apellido es demasiado largo' })
  primerApellido!: string;

  @IsOptional()
  @Transform(recortar)
  @IsString({ message: 'El segundo apellido no es válido' })
  @MaxLength(191, { message: 'El segundo apellido es demasiado largo' })
  segundoApellido?: string;

  @Transform(recortar)
  @IsString(obligatorio('La clave ISSEMyM'))
  @IsNotEmpty(obligatorio('La clave ISSEMyM'))
  // Igual que el padrón de SIMCG.
  @Matches(/^\d{1,7}$/, {
    message: 'La clave ISSEMyM debe tener de 1 a 7 dígitos',
  })
  cveIssemym!: string;

  @IsInt({ message: 'Selecciona la adscripción' })
  @Min(1, { message: 'Selecciona la adscripción' })
  tipoDependencia!: number;

  @IsInt({ message: 'Selecciona la dirección' })
  @Min(1, { message: 'Selecciona la dirección' })
  tipoDireccion!: number;

  @IsInt({ message: 'Selecciona el departamento' })
  @Min(1, { message: 'Selecciona el departamento' })
  tipoDepartamento!: number;

  @Transform(minusculas)
  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(191, { message: 'El correo es demasiado largo' })
  email!: string;

  @Transform(minusculas)
  @CoincideCon('email', { message: 'La confirmación del correo no coincide' })
  confirmarEmail!: string;

  @IsString({ message: 'La contraseña es obligatoria' })
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(128, { message: 'La contraseña es demasiado larga' })
  password!: string;

  @CoincideCon('password', {
    message: 'La confirmación de la contraseña no coincide',
  })
  confirmarPassword!: string;

  @Equals(true, { message: 'Debes aceptar el aviso de privacidad' })
  aceptaAviso!: boolean;
}
