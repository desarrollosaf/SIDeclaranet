import { IsString, MaxLength } from 'class-validator';
import { TextoMayusculas } from './transformaciones';
import { IdCatalogo, Opcional, RequeridoSi } from './validadores';
import { Entero, MAXIMO_TEXTO } from './intereses-b.comun';

// Ids fijos del sistema viejo: tipo_titular_donativos 7 «dependiente» y 20 «fundación»;
// forma_recepcion_donativos 2 «en especie» y 3 «otro».
export const TITULAR_DEPENDIENTE = 7;
export const TITULAR_FUNDACION = 20;
export const FORMA_ESPECIE = 2;
export const FORMA_OTRO = 3;
export const MAXIMO_OBSERVACIONES_DONATIVO = 500;

// Donativos: como donativos/form.blade.php.
export class DonativoDto {
  @IdCatalogo('El tipo de donativo es obligatorio')
  tipoDonativosId!: number;

  @IdCatalogo('El titular del donativo es obligatorio')
  titularId!: number;

  @RequeridoSi(
    (o: DonativoDto) => o.titularId === TITULAR_DEPENDIENTE,
    'Especifique el titular del donativo',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especifiqueDependiente?: string | null;

  @RequeridoSi(
    (o: DonativoDto) => o.titularId === TITULAR_FUNDACION,
    'Especifique la fundación',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especifiqueFundacion?: string | null;

  @IdCatalogo('La forma de recepción del donativo es obligatoria')
  formaRecepcionId!: number;

  @RequeridoSi(
    (o: DonativoDto) => o.formaRecepcionId === FORMA_OTRO,
    'Especifique la forma de recepción',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especifiqueOtro?: string | null;

  @RequeridoSi(
    (o: DonativoDto) => o.formaRecepcionId === FORMA_ESPECIE,
    'Especifique el donativo',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especifiqueDonativo?: string | null;

  @Entero('El monto del donativo no es válido (solo enteros, hasta 9 dígitos)')
  montoDonativo!: number;

  @IdCatalogo('El tipo de moneda es obligatorio')
  tipoMondedaId!: number;

  // Aunque la etiqueta vieja lleva *, el formulario la deja opcional (required = false).
  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_OBSERVACIONES_DONATIVO)
  observaciones?: string | null;
}
