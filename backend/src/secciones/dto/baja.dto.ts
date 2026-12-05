import { IsString, MaxLength } from 'class-validator';
import { TextoMayusculas } from './transformaciones';
import { IdCatalogo, Opcional } from './validadores';

// Cuerpo del DELETE de un registro. Si el registro ya se envió, el manejador exige el motivo
// (y "motivoBaja" cuando el motivo es "otro"); si no se envió, se ignora.
export class BajaDto {
  @Opcional()
  @IdCatalogo('El motivo de baja no es válido')
  motivoBajaId?: number | null;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(255)
  motivoBaja?: string | null;
}
