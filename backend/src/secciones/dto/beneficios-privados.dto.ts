import { IsString, Matches, MaxLength } from 'class-validator';
import { TextoMayusculas } from './transformaciones';
import {
  IdCatalogo,
  MENSAJE_RFC_FISICA,
  MENSAJE_RFC_MORAL,
  Opcional,
  RFC_FISICA,
  RFC_MORAL,
  RequeridoSi,
} from './validadores';
import {
  Entero,
  MAXIMO_OBSERVACIONES,
  MAXIMO_TEXTO,
  PERSONA_FISICA,
} from './intereses-b.comun';

// Ids fijos del sistema viejo: tipo_beneficios 4 «otro», beneficiarios_programas 18 «otro»,
// sectores 17 «otro», forma_recepciones 1 «monetario» (el resto es en especie).
export const TIPO_BENEFICIO_OTRO = 4;
export const BENEFICIARIO_OTRO = 18;
export const SECTOR_OTRO = 17;
export const FORMA_MONETARIA = 1;

// Beneficios privados: como beneficiosPrivados/form.blade.php.
export class BeneficioPrivadoDto {
  @IdCatalogo('El tipo de beneficio es obligatorio')
  tipoBeneficioId!: number;

  @RequeridoSi(
    (o: BeneficioPrivadoDto) => o.tipoBeneficioId === TIPO_BENEFICIO_OTRO,
    'Especifique el tipo de beneficio',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  tipoBeneficio?: string | null;

  @IdCatalogo('El beneficiario es obligatorio')
  beneficiarioId!: number;

  @RequeridoSi(
    (o: BeneficioPrivadoDto) => o.beneficiarioId === BENEFICIARIO_OTRO,
    'Especifique el beneficiario',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  beneficiario?: string | null;

  @IdCatalogo('El sector productivo es obligatorio')
  sectorId!: number;

  @RequeridoSi(
    (o: BeneficioPrivadoDto) => o.sectorId === SECTOR_OTRO,
    'Especifique el sector',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  sector?: string | null;

  @IdCatalogo('El otorgante es obligatorio')
  otorganteId!: number;

  // Persona física (otorgante 1): nombre y RFC.
  @RequeridoSi(
    (o: BeneficioPrivadoDto) => o.otorganteId === PERSONA_FISICA,
    'El nombre del otorgante es obligatorio',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombreOtorgante?: string | null;

  @RequeridoSi(
    (o: BeneficioPrivadoDto) => o.otorganteId === PERSONA_FISICA,
    'El RFC del otorgante es obligatorio',
  )
  @TextoMayusculas()
  @IsString()
  @Matches(RFC_FISICA, { message: MENSAJE_RFC_FISICA })
  rfcOtorgante?: string | null;

  // Persona moral (cualquier otro otorgante): razón social y RFC.
  @RequeridoSi(
    (o: BeneficioPrivadoDto) => o.otorganteId !== PERSONA_FISICA,
    'La razón social del otorgante es obligatoria',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  razonSocialOtorgante?: string | null;

  @RequeridoSi(
    (o: BeneficioPrivadoDto) => o.otorganteId !== PERSONA_FISICA,
    'El RFC del otorgante es obligatorio',
  )
  @TextoMayusculas()
  @IsString()
  @Matches(RFC_MORAL, { message: MENSAJE_RFC_MORAL })
  rfcOtorganteM?: string | null;

  @IdCatalogo('La forma de recepción es obligatoria')
  formaRecepcionId!: number;

  // Monetario: tipo de moneda y monto mensual. En especie: descripción del beneficio.
  @RequeridoSi(
    (o: BeneficioPrivadoDto) => o.formaRecepcionId === FORMA_MONETARIA,
    'El tipo de moneda es obligatorio',
  )
  @IdCatalogo('El tipo de moneda no es válido')
  tipoMonedasId?: number | null;

  @RequeridoSi(
    (o: BeneficioPrivadoDto) => o.formaRecepcionId !== FORMA_MONETARIA,
    'Especifique el beneficio',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especie?: string | null;

  @RequeridoSi(
    (o: BeneficioPrivadoDto) => o.formaRecepcionId === FORMA_MONETARIA,
    'El monto mensual es obligatorio',
  )
  @Entero('El monto mensual no es válido (solo enteros, hasta 9 dígitos)')
  montoMensual?: number | null;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_OBSERVACIONES)
  aclaraciones?: string | null;
}
