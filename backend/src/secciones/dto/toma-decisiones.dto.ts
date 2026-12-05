import {
  IsIn,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { TextoMayusculas } from './transformaciones';
import { FechaIso, IdCatalogo, Opcional, RequeridoSi } from './validadores';
import {
  Entero,
  LUGAR_MEXICO,
  MAXIMO_OBSERVACIONES,
  MAXIMO_TEXTO,
  RFC_MORAL,
  SI,
} from './intereses-a.dto';

// Id de «otro, especifique» en tipo_instituciones.
export const INSTITUCION_OTRA = 5;
const LETRAS_PUESTO = /^[a-zA-ZÀ-ÿ∂ð ,.'-]{2,50}$/;

// Participación en la toma de decisiones: como ParticipaDecision/form.blade.php.
export class TomaDecisionesDto {
  @IdCatalogo('El titular de la participación es obligatorio')
  tipoRelacionesId!: number;

  @IdCatalogo('El tipo de institución es obligatorio')
  tipoInstitucionesId!: number;

  @RequeridoSi(
    (o: TomaDecisionesDto) => o.tipoInstitucionesId === INSTITUCION_OTRA,
    'Especifique el tipo de institución',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especifiqueInstitucion?: string | null;

  @TextoMayusculas()
  @IsString({ message: 'El nombre de la institución es obligatorio' })
  @IsNotEmpty({ message: 'El nombre de la institución es obligatorio' })
  @MaxLength(MAXIMO_TEXTO)
  nombreInstitucion!: string;

  @TextoMayusculas()
  @IsString({ message: 'El RFC es obligatorio' })
  @IsNotEmpty({ message: 'El RFC es obligatorio' })
  @Matches(RFC_MORAL, { message: 'Ingresa RFC a 12 dígitos' })
  rfc!: string;

  @TextoMayusculas()
  @IsString({ message: 'El puesto o rol es obligatorio' })
  @IsNotEmpty({ message: 'El puesto o rol es obligatorio' })
  @Matches(LETRAS_PUESTO, {
    message: 'El puesto o rol debe tener entre 2 y 50 letras',
  })
  puestoRol!: string;

  @FechaIso('La fecha de inicio de participación no es válida')
  fechaInicio!: string;

  // 1 = sí, 2 = no (texto en la columna del sistema viejo).
  @Transform(({ value }: { value: unknown }) =>
    value === null || value === undefined || value === ''
      ? null
      : Number(value),
  )
  @IsIn([1, 2], { message: 'Indique si recibe remuneración' })
  remuneracion!: number;

  @RequeridoSi(
    (o: TomaDecisionesDto) => o.remuneracion === SI,
    'El monto mensual neto es obligatorio',
  )
  @Entero('El monto mensual neto no es válido', 0, 99_999_999)
  montoMensual?: number | null;

  @IdCatalogo('El lugar donde se ubica es obligatorio')
  lugaresUbicacionId!: number;

  @RequeridoSi(
    (o: TomaDecisionesDto) => o.lugaresUbicacionId === LUGAR_MEXICO,
    'La entidad federativa es obligatoria',
  )
  @IdCatalogo('La entidad federativa no es válida')
  entidadesId?: number | null;

  @RequeridoSi(
    (o: TomaDecisionesDto) =>
      o.lugaresUbicacionId != null && o.lugaresUbicacionId !== LUGAR_MEXICO,
    'El país donde se localiza es obligatorio',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  pais?: string | null;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_OBSERVACIONES)
  aclaraciones?: string | null;
}
