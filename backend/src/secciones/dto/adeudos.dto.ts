import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { TextoMayusculas } from './transformaciones';
import { IdCatalogo, Opcional, RequeridoSi } from './validadores';
import { EnteroMonto, FechaPasada, TextoCorto } from './personas-comunes.dto';

// titular_inversiones.id "en copropiedad con terceros": piden codeudor (la misma lista del viejo).
export const TITULARES_CON_CODEUDOR: readonly number[] = [
  3, 4, 6, 8, 10, 13, 15, 18, 19, 24,
];
export const TIPO_ADEUDO_OTRO = 7; // tipo_adeudos.id "otros (especifique)"
const TIPO_PERSONA_MORAL = 2; // tipo_persona.id (1 física, 2 moral)
const UBICACION_MEXICO = 1; // lugares_ubicacion.id (1 México, 2 extranjero)
const UBICACION_EXTRANJERO = 2;

const conCodeudor = (o: AdeudoDto) =>
  TITULARES_CON_CODEUDOR.includes(o.titularAdeudoId);

// Adeudos / pasivos del declarante, su pareja o dependientes económicos.
export class AdeudoDto {
  @IdCatalogo('El titular del adeudo es obligatorio')
  titularAdeudoId!: number;

  @IdCatalogo('El tipo de adeudo es obligatorio')
  tipoAdeudoId!: number;

  @RequeridoSi(
    (o: AdeudoDto) => o.tipoAdeudoId === TIPO_ADEUDO_OTRO,
    'Especifique el tipo de adeudo',
  )
  @TextoCorto(255)
  especifiqueAdeudo?: string | null;

  @EnteroMonto('El plazo en meses debe ser un número entero', 999)
  plazoMeses!: number;

  @TextoMayusculas()
  @IsString({ message: 'El número de cuenta o contrato es obligatorio' })
  @IsNotEmpty({ message: 'El número de cuenta o contrato es obligatorio' })
  @Matches(/^[0-9A-ZÀ-ÖØ-Þ ,.-]{1,16}$/, {
    message: 'El número de cuenta o contrato no es válido (máx. 16 caracteres)',
  })
  numeroCuenta!: string;

  @FechaPasada('La fecha de adquisición no es válida')
  fechaAdquisicion!: string;

  @EnteroMonto('El monto original del adeudo no es válido')
  montoAdeudo!: number;

  @IdCatalogo('El tipo de moneda es obligatorio')
  tipoMoneda!: number;

  @EnteroMonto('El saldo insoluto no es válido')
  saldoInsoluto!: number;

  // ----- Codeudor (solo si el titular es en copropiedad con terceros) -----
  @RequeridoSi(conCodeudor, 'El tipo de persona del codeudor es obligatorio')
  @IdCatalogo('El tipo de persona del codeudor no es válido')
  codeudorId?: number | null;

  @RequeridoSi(conCodeudor, 'El nombre del codeudor es obligatorio')
  @TextoCorto(255)
  nombreCodeudor?: string | null;

  @RequeridoSi(conCodeudor, 'El RFC del codeudor es obligatorio')
  @TextoMayusculas()
  @Matches(/^[A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{2,3}$/, {
    message: 'El RFC del codeudor no es válido',
  })
  rfcCodeudor?: string | null;

  // ----- Otorgante del crédito -----
  @IdCatalogo('El otorgante del crédito es obligatorio')
  tipoOtorganteId!: number;

  @TextoMayusculas()
  @IsString({ message: 'El nombre del otorgante es obligatorio' })
  @IsNotEmpty({ message: 'El nombre del otorgante es obligatorio' })
  @MaxLength(255, { message: 'El nombre del otorgante es demasiado largo' })
  nombreOtorgante!: string;

  // Persona moral: obligatorio (12 caracteres); persona física: opcional (10 a 13).
  @RequeridoSi(
    (o: AdeudoDto) => o.tipoOtorganteId === TIPO_PERSONA_MORAL,
    'El RFC del otorgante es obligatorio',
  )
  @TextoMayusculas()
  @Matches(/^[A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{0,3}$/, {
    message: 'El RFC del otorgante no es válido',
  })
  rfcOtorgante?: string | null;

  // ----- Localización -----
  @IdCatalogo('La localización del adeudo es obligatoria')
  ubicacionAdeudoId!: number;

  @RequeridoSi(
    (o: AdeudoDto) => o.ubicacionAdeudoId === UBICACION_MEXICO,
    'La entidad federativa es obligatoria',
  )
  @IdCatalogo('La entidad federativa no es válida')
  entidadFederativa?: number | null;

  @RequeridoSi(
    (o: AdeudoDto) => o.ubicacionAdeudoId === UBICACION_EXTRANJERO,
    'El país donde se localiza es obligatorio',
  )
  @IdCatalogo('El país no es válido')
  paisId?: number | null;

  @Opcional()
  @TextoCorto(2000)
  aclaracionesObservaciones?: string | null;
}
