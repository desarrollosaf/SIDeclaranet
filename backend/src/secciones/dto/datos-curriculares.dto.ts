import { IsString, MaxLength } from 'class-validator';
import { IsNotEmpty } from 'class-validator';
import {
  NIVELES_SIN_CARRERA,
  ESTATUS_CURSANDO,
} from '../constantes-patrimonial';
import { TextoMayusculas } from './transformaciones';
import { FechaHasta } from './validadores-patrimonial';
import { IdCatalogo, Opcional, RequeridoSi } from './validadores';

// Último grado de estudios del declarante (una fila por registro).
export class DatosCurricularesDto {
  @IdCatalogo('El nivel es obligatorio')
  nivelId!: number;

  @TextoMayusculas()
  @IsString({ message: 'La institución educativa es obligatoria' })
  @IsNotEmpty({ message: 'La institución educativa es obligatoria' })
  @MaxLength(255)
  institucionEducativa!: string;

  // Primaria, secundaria y bachillerato no tienen carrera o área de conocimiento.
  @TextoMayusculas()
  @RequeridoSi(
    (o: DatosCurricularesDto) =>
      !NIVELES_SIN_CARRERA.includes(Number(o.nivelId)),
    'La carrera o área de conocimiento es obligatoria',
  )
  @IsString()
  @MaxLength(255)
  carreraArea?: string | null;

  @IdCatalogo('El estatus es obligatorio')
  estatusId!: number;

  // Cursando todavía no tiene documento ni fecha de obtención.
  @RequeridoSi(
    (o: DatosCurricularesDto) => Number(o.estatusId) !== ESTATUS_CURSANDO,
    'El documento obtenido es obligatorio',
  )
  @IdCatalogo('El documento obtenido no es válido')
  documentoId?: number | null;

  @RequeridoSi(
    (o: DatosCurricularesDto) => Number(o.estatusId) !== ESTATUS_CURSANDO,
    'La fecha de obtención del documento es obligatoria',
  )
  @FechaHasta('La fecha de obtención del documento no es válida o es futura')
  fechaDocumento?: string | null;

  @IdCatalogo('El lugar donde se ubica es obligatorio')
  lugarUbicacionId!: number;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(1000)
  observaciones?: string | null;
}
