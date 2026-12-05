import { IsString, Matches, MaxLength } from 'class-validator';
import { TextoMayusculas } from './transformaciones';
import { FechaIso, IdCatalogo, Opcional } from './validadores';
import {
  Entero,
  MAXIMO_OBSERVACIONES,
  MENSAJE_NOMBRE,
  NOMBRE_PERSONA,
} from './intereses-b.comun';

// RFC de persona física a 13 caracteres, como el patrón del formulario viejo.
export const RFC_PARTICIPACION = /^[A-ZÑ&]{4}\d{6}[A-Z0-9]{3}$/;

// Participación en asociaciones: como participaciones/form.blade.php.
export class ParticipacionAsociacionDto {
  @TextoMayusculas()
  @IsString({ message: 'El nombre es obligatorio' })
  @Matches(NOMBRE_PERSONA, { message: MENSAJE_NOMBRE })
  nombre!: string;

  @TextoMayusculas()
  @IsString({ message: 'El primer apellido es obligatorio' })
  @Matches(NOMBRE_PERSONA, { message: MENSAJE_NOMBRE })
  primerApellido!: string;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @Matches(NOMBRE_PERSONA, { message: MENSAJE_NOMBRE })
  segundoApellido?: string | null;

  @FechaIso('La fecha de nacimiento no es válida')
  fechaNacimiento!: string;

  @TextoMayusculas()
  @IsString({ message: 'El RFC es obligatorio' })
  @Matches(RFC_PARTICIPACION, { message: 'Ingresa RFC a 13 caracteres' })
  rfc!: string;

  @IdCatalogo('El titular de la participación económica es obligatorio')
  tipoTitularDonativoId!: number;

  @IdCatalogo('La institución en la que participa es obligatoria')
  institucionParticipacionId!: number;

  @IdCatalogo('La naturaleza del vínculo es obligatoria')
  tipoParticipacionId!: number;

  @Entero('La frecuencia anual debe ser un entero de 1 a 10000', 1, 10000)
  frecuenciaAnual!: number;

  @IdCatalogo('El tipo de persona jurídica colectiva es obligatorio')
  tipoOrganizacionId!: number;

  @IdCatalogo('El tipo de colaboración es obligatorio')
  tipoColaboracionId!: number;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_OBSERVACIONES)
  observaciones?: string | null;
}
