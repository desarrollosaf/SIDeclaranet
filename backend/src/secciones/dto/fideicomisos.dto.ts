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
  MAXIMO_OBSERVACIONES,
  MAXIMO_TEXTO,
  PERSONA_FISICA,
  PERSONA_MORAL,
} from './intereses-b.comun';

// Ids fijos del sistema viejo: sectores 17 «otro»; lugares_ubicacion 1 México, 2 extranjero.
export const SECTOR_FIDEICOMISO_OTRO = 17;
export const LUGAR_MEXICO = 1;
export const LUGAR_EXTRANJERO = 2;

// Fideicomisos: como Fideicomisos/form.blade.php. Cuatro partes (el fideicomiso, fideicomitente,
// fiduciario y fideicomisario), cada una persona física (1) o moral (2) con su nombre y RFC.
export class FideicomisoDto {
  @IdCatalogo('El titular de la participación es obligatorio')
  tipoRelacionesId!: number;

  @IdCatalogo('El tipo de fideicomiso es obligatorio')
  tipoFideicomisosId!: number;

  @IdCatalogo('El tipo de participación es obligatorio')
  tipoParticipacionFideicomisosId!: number;

  @IdCatalogo('El tipo de persona del fideicomiso es obligatorio')
  tipoPersonaFideicomiso!: number;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFideicomiso === PERSONA_FISICA,
    'Falta el nombre de la persona física',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombrePersonaFisica?: string | null;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFideicomiso === PERSONA_FISICA,
    'Falta el RFC de la persona física',
  )
  @TextoMayusculas()
  @IsString()
  @Matches(RFC_FISICA, { message: MENSAJE_RFC_FISICA })
  rfcPersonaFisica?: string | null;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFideicomiso === PERSONA_MORAL,
    'Falta la razón social de la persona moral',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombrePersonaMoral?: string | null;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFideicomiso === PERSONA_MORAL,
    'Falta el RFC de la persona moral',
  )
  @TextoMayusculas()
  @IsString()
  @Matches(RFC_MORAL, { message: MENSAJE_RFC_MORAL })
  rfcPersonaMoral?: string | null;

  @IdCatalogo('El tipo de persona del fideicomitente es obligatorio')
  tipoPersonaFideicomitente!: number;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFideicomitente === PERSONA_FISICA,
    'Falta el nombre del fideicomitente',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombreFideicomitenteFisica?: string | null;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFideicomitente === PERSONA_FISICA,
    'Falta el RFC del fideicomitente',
  )
  @TextoMayusculas()
  @IsString()
  @Matches(RFC_FISICA, { message: MENSAJE_RFC_FISICA })
  rfcFideicomitenteFisica?: string | null;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFideicomitente === PERSONA_MORAL,
    'Falta la razón social del fideicomitente',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombreFideicomitenteMoral?: string | null;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFideicomitente === PERSONA_MORAL,
    'Falta el RFC del fideicomitente',
  )
  @TextoMayusculas()
  @IsString()
  @Matches(RFC_MORAL, { message: MENSAJE_RFC_MORAL })
  rfcFideicomitenteMoral?: string | null;

  @IdCatalogo('El tipo de persona del fiduciario es obligatorio')
  tipoPersonaFiduciario!: number;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFiduciario === PERSONA_FISICA,
    'Falta el nombre del fiduciario',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombreFiduciarioFisica?: string | null;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFiduciario === PERSONA_FISICA,
    'Falta el RFC del fiduciario',
  )
  @TextoMayusculas()
  @IsString()
  @Matches(RFC_FISICA, { message: MENSAJE_RFC_FISICA })
  rfcFiduciarioFisica?: string | null;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFiduciario === PERSONA_MORAL,
    'Falta la razón social del fiduciario',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombreFiduciarioMoral?: string | null;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFiduciario === PERSONA_MORAL,
    'Falta el RFC del fiduciario',
  )
  @TextoMayusculas()
  @IsString()
  @Matches(RFC_MORAL, { message: MENSAJE_RFC_MORAL })
  rfcFiduciarioMoral?: string | null;

  @IdCatalogo('El tipo de persona del fideicomisario es obligatorio')
  tipoPersonaFideicomisario!: number;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFideicomisario === PERSONA_FISICA,
    'Falta el nombre del fideicomisario',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombreFideicomisarioFisica?: string | null;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFideicomisario === PERSONA_FISICA,
    'Falta el RFC del fideicomisario',
  )
  @TextoMayusculas()
  @IsString()
  @Matches(RFC_FISICA, { message: MENSAJE_RFC_FISICA })
  rfcFideicomisarioFisica?: string | null;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFideicomisario === PERSONA_MORAL,
    'Falta la razón social del fideicomisario',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombreFideicomisarioMoral?: string | null;

  @RequeridoSi(
    (o: FideicomisoDto) => o.tipoPersonaFideicomisario === PERSONA_MORAL,
    'Falta el RFC del fideicomisario',
  )
  @TextoMayusculas()
  @IsString()
  @Matches(RFC_MORAL, { message: MENSAJE_RFC_MORAL })
  rfcFideicomisarioMoral?: string | null;

  @IdCatalogo('El sector es obligatorio')
  sectoresId!: number;

  @RequeridoSi(
    (o: FideicomisoDto) => o.sectoresId === SECTOR_FIDEICOMISO_OTRO,
    'Especifique el sector',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especifiqueSector?: string | null;

  @IdCatalogo('El lugar donde se localiza el fideicomiso es obligatorio')
  lugaresUbicacionId!: number;

  @RequeridoSi(
    (o: FideicomisoDto) => o.lugaresUbicacionId === LUGAR_MEXICO,
    'La entidad federativa es obligatoria',
  )
  @IdCatalogo('La entidad federativa no es válida')
  entidadesId?: number | null;

  @RequeridoSi(
    (o: FideicomisoDto) => o.lugaresUbicacionId === LUGAR_EXTRANJERO,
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
