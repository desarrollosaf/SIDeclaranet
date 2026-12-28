import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { CoincideCon } from '../../common/validators/coincide-con';

export class CambiarDto {
  // La contraseña actual puede llevar cualquier carácter (lo lee RechazarHtmlPipe).
  static readonly camposSinRevisarHtml: readonly string[] = ['actual'];

  @IsString()
  @IsNotEmpty({ message: 'La contraseña actual es obligatoria' })
  @MaxLength(128)
  actual!: string;

  @IsString({ message: 'La contraseña nueva es obligatoria' })
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(128, { message: 'La contraseña es demasiado larga' })
  password!: string;

  @CoincideCon('password', {
    message: 'La confirmación de la contraseña no coincide',
  })
  confirmarPassword!: string;
}
