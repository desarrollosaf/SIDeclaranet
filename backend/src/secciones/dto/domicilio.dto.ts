import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { TextoLimpio, TextoMayusculas } from './transformaciones';

// Domicilio del declarante (México): como el formulario del Declaranet viejo.
export class DomicilioDto {
  @TextoMayusculas()
  @IsString({ message: 'La calle es obligatoria' })
  @IsNotEmpty({ message: 'La calle es obligatoria' })
  @MaxLength(255)
  calle!: string;

  @TextoMayusculas()
  @IsString({ message: 'El número exterior es obligatorio' })
  @IsNotEmpty({ message: 'El número exterior es obligatorio' })
  @MaxLength(255)
  numExt!: string;

  @IsOptional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(255)
  numInt?: string | null;

  @IsInt({ message: 'La entidad federativa es obligatoria' })
  entidadId!: number;

  @IsInt({ message: 'El municipio o alcaldía es obligatorio' })
  municipioId!: number;

  @TextoMayusculas()
  @IsString({ message: 'La colonia o localidad es obligatoria' })
  @IsNotEmpty({ message: 'La colonia o localidad es obligatoria' })
  @MaxLength(255)
  colonia!: string;

  @IsOptional()
  @TextoLimpio()
  @Matches(/^\d{5}$/, { message: 'El código postal debe tener 5 dígitos' })
  codigoPostal?: string | null;

  @IsOptional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(255)
  observaciones?: string | null;
}
