import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { TextoMayusculas } from './transformaciones';
import {
  IdCatalogo,
  MENSAJE_RFC_MORAL,
  Opcional,
  RFC_MORAL,
  RequeridoSi,
} from './validadores';
import {
  Entero,
  MAXIMO_OBSERVACIONES,
  MAXIMO_TEXTO,
  SECTOR_OTRO,
  SI,
} from './intereses-a.dto';

// Id de «otro» en relacion_transmisores (Titular de la participación).
export const TITULAR_OTRO = 20;

// Participación en empresas, sociedades o asociaciones: como ParticipacionEmpresas/form.blade.php.
export class ParticipacionEmpresaDto {
  @IdCatalogo('El titular de la participación es obligatorio')
  relacionTransmisoresId!: number;

  @RequeridoSi(
    (o: ParticipacionEmpresaDto) => o.relacionTransmisoresId === TITULAR_OTRO,
    'Especifique el titular de la participación',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  participacionOtro?: string | null;

  @TextoMayusculas()
  @IsString({ message: 'El nombre de la empresa es obligatorio' })
  @IsNotEmpty({ message: 'El nombre de la empresa es obligatorio' })
  @MaxLength(MAXIMO_TEXTO)
  nombreEmpresa!: string;

  @TextoMayusculas()
  @IsString({ message: 'El RFC es obligatorio' })
  @IsNotEmpty({ message: 'El RFC es obligatorio' })
  @Matches(RFC_MORAL, { message: MENSAJE_RFC_MORAL })
  rfcEmpresa!: string;

  @Entero('El porcentaje de participación debe estar entre 1 y 100', 1, 100)
  porcentaje!: number;

  @IdCatalogo('El tipo de participación es obligatorio')
  tipoParticipacionId!: number;

  @IdCatalogo('El tipo de sociedad es obligatorio')
  tipoSociedadId!: number;

  @TextoMayusculas()
  @IsString({ message: 'Especifique la sociedad' })
  @IsNotEmpty({ message: 'Especifique la sociedad' })
  @MaxLength(MAXIMO_TEXTO)
  especifiqueSociedad!: string;

  @IdCatalogo('La modalidad de la participación es obligatoria')
  tipoModalidadId!: number;

  @IdCatalogo('Indique si recibe remuneración por su participación')
  tipoRespuestaId!: number;

  @RequeridoSi(
    (o: ParticipacionEmpresaDto) => o.tipoRespuestaId === SI,
    'El monto mensual neto es obligatorio',
  )
  @Entero('El monto mensual neto no es válido', 1)
  montoMensual?: number | null;

  @IdCatalogo('El lugar donde se ubica es obligatorio')
  partUbicacionId!: number;

  @IdCatalogo('El sector productivo es obligatorio')
  sectorProductivoId!: number;

  @RequeridoSi(
    (o: ParticipacionEmpresaDto) => o.sectorProductivoId === SECTOR_OTRO,
    'Especifique el sector productivo',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especSector?: string | null;

  @Opcional()
  @IdCatalogo('La entidad federativa no es válida')
  entidadId?: number | null;

  @Opcional()
  @IdCatalogo('El país no es válido')
  paisId?: number | null;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_OBSERVACIONES)
  observaciones?: string | null;
}
