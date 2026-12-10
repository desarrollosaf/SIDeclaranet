import { IsString, Matches, MaxLength } from 'class-validator';
import { TextoMayusculas } from './transformaciones';
import {
  FechaIso,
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
  LUGAR_MEXICO,
  MAXIMO_OBSERVACIONES,
  MAXIMO_TEXTO,
  SECTOR_OTRO,
  SI,
} from './intereses-a.dto';

// regimen_fiscal.id 1 = persona física; tipo_representaciones.id 2 = representado (sin remuneración).
export const REGIMEN_FISICA = 1;
export const TIPO_REPRESENTADO = 2;

const esFisica = (o: RepresentacionDto) =>
  o.regimenRepresentanteId === REGIMEN_FISICA;
const esMoral = (o: RepresentacionDto) =>
  o.regimenRepresentanteId != null && !esFisica(o);

// Representación: como Representacion/form.blade.php. El nombre y RFC del representante son una
// sola columna; el formulario los captura en campos distintos según sea persona física o moral.
export class RepresentacionDto {
  @IdCatalogo('El titular de la representación es obligatorio')
  titularId!: number;

  @IdCatalogo('El tipo de representación es obligatorio')
  tipoRepresentacionId!: number;

  @FechaIso('La fecha de inicio de la representación no es válida')
  fechaRepresentacion!: string;

  @IdCatalogo('Seleccione si es persona física o moral')
  regimenRepresentanteId!: number;

  @RequeridoSi(
    esFisica,
    'El nombre del representante / representado es obligatorio',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombreRepresentanteFisica?: string | null;

  @RequeridoSi(esFisica, 'El RFC es obligatorio')
  @TextoMayusculas()
  @Matches(RFC_FISICA, { message: MENSAJE_RFC_FISICA })
  rfcRepresentanteFisica?: string | null;

  @RequeridoSi(
    esMoral,
    'La razón social del representante / representado es obligatoria',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombreRepresentanteMoral?: string | null;

  @RequeridoSi(esMoral, 'El RFC es obligatorio')
  @TextoMayusculas()
  @Matches(RFC_MORAL, { message: MENSAJE_RFC_MORAL })
  rfcRepresentanteMoral?: string | null;

  // Un representado no recibe remuneración: no se pregunta.
  @RequeridoSi(
    (o: RepresentacionDto) => o.tipoRepresentacionId !== TIPO_REPRESENTADO,
    'Indique si recibe remuneración por su representación',
  )
  @IdCatalogo('La respuesta no es válida')
  respuestaId?: number | null;

  @RequeridoSi(
    (o: RepresentacionDto) => o.respuestaId === SI,
    'El monto mensual neto es obligatorio',
  )
  @Entero('El monto mensual neto no es válido', 1, 1_000_000_000)
  montoMensual?: number | null;

  @IdCatalogo('El sector productivo es obligatorio')
  tipoSectorId!: number;

  @RequeridoSi(
    (o: RepresentacionDto) => o.tipoSectorId === SECTOR_OTRO,
    'Especifique el sector productivo',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especifique?: string | null;

  @IdCatalogo('El lugar donde se ubica es obligatorio')
  lugarUbicaId!: number;

  @RequeridoSi(
    (o: RepresentacionDto) => o.lugarUbicaId === LUGAR_MEXICO,
    'La entidad federativa es obligatoria',
  )
  @IdCatalogo('La entidad federativa no es válida')
  entidadId?: number | null;

  @RequeridoSi(
    (o: RepresentacionDto) =>
      o.lugarUbicaId != null && o.lugarUbicaId !== LUGAR_MEXICO,
    'El país donde se localiza es obligatorio',
  )
  @IdCatalogo('El país no es válido')
  paisId?: number | null;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_OBSERVACIONES)
  observaciones?: string | null;
}
