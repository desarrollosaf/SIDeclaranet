import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { REGIMEN_OTRO, SITUACIONES_CON_PAREJA } from '../secciones.constantes';
import { Correo, TextoLimpio, TextoMayusculas } from './transformaciones';

const MENSAJE_TELEFONO = 'El teléfono debe tener 10 dígitos';

const conPareja = (o: DatosGeneralesDto) =>
  SITUACIONES_CON_PAREJA.includes(o.situacionPersonalId);

// Datos generales del declarante (los datos del padrón van aparte, solo lectura).
export class DatosGeneralesDto {
  @IsOptional()
  @Correo()
  @IsEmail({}, { message: 'El correo institucional no es válido' })
  @MaxLength(255)
  correoInstitucional?: string | null;

  @Correo()
  @IsEmail({}, { message: 'El correo personal no es válido' })
  @MaxLength(255)
  correoPersonal!: string;

  @IsOptional()
  @TextoLimpio()
  @Matches(/^\d{10}$/, { message: MENSAJE_TELEFONO })
  telefonoCasa?: string | null;

  @TextoLimpio()
  @Matches(/^\d{10}$/, { message: MENSAJE_TELEFONO })
  telefonoPersonal!: string;

  @IsInt({ message: 'La situación personal es obligatoria' })
  situacionPersonalId!: number;

  // Solo se pide si la situación implica pareja; si no, el manejador la deja en null.
  @ValidateIf(conPareja)
  @IsInt({ message: 'El régimen matrimonial es obligatorio' })
  regimenMatrimonialId?: number | null;

  // Solo se pide si el régimen es "otro".
  @ValidateIf(
    (o: DatosGeneralesDto) =>
      conPareja(o) && o.regimenMatrimonialId === REGIMEN_OTRO,
  )
  @TextoMayusculas()
  @IsString({ message: 'Especifica el régimen matrimonial' })
  @IsNotEmpty({ message: 'Especifica el régimen matrimonial' })
  @MaxLength(255)
  regimenEspecificar?: string | null;

  @IsInt({ message: 'El país es obligatorio' })
  paisId!: number;

  @IsInt({ message: 'La nacionalidad es obligatoria' })
  nacionalidadId!: number;

  // Obligatoria si la declaración no es inicial (lo valida el manejador según el tipo).
  @IsOptional()
  @IsInt()
  respuestaId?: number | null;

  @IsOptional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(255)
  observaciones?: string | null;
}
