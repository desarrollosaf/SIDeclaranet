import { IsIn, IsString, Matches, MaxLength } from 'class-validator';
import {
  AMBITO_NO_DISPONIBLE,
  AMBITO_OTRO,
  AMBITO_PRIVADO,
  AMBITO_PUBLICO,
  SECTOR_OTRO,
} from '../constantes-patrimonial';
import { TextoMayusculas } from './transformaciones';
import { FechaHasta } from './validadores-patrimonial';
import {
  IdCatalogo,
  MENSAJE_RFC_AMBOS,
  Opcional,
  RFC_AMBOS,
  RequeridoSi,
} from './validadores';

const esPublico = (o: ExperienciaLaboralDto) =>
  Number(o.ambitoSectorId) === AMBITO_PUBLICO;
// "Otro" usa los mismos campos que el sector privado.
const esPrivado = (o: ExperienciaLaboralDto) =>
  [AMBITO_PRIVADO, AMBITO_OTRO].includes(Number(o.ambitoSectorId));

const MSG_AMBITO = 'El ámbito / sector es obligatorio';

// Experiencia laboral: campos alternos según el ámbito / sector en el que laboró.
export class ExperienciaLaboralDto {
  @IdCatalogo(MSG_AMBITO)
  // El ámbito 4 («no disponible») no se ofrece en la lista, pero un registro con él conserva fechas y lugar.
  @IsIn([AMBITO_PUBLICO, AMBITO_PRIVADO, AMBITO_OTRO, AMBITO_NO_DISPONIBLE], {
    message: MSG_AMBITO,
  })
  ambitoSectorId!: number;

  // ----- Sector público -----

  @RequeridoSi(esPublico, 'El nivel / orden de gobierno es obligatorio')
  @IdCatalogo('El nivel / orden de gobierno no es válido')
  nivelOrdenGobiernoId?: number | null;

  @RequeridoSi(esPublico, 'El ámbito público es obligatorio')
  @IdCatalogo('El ámbito público no es válido')
  ambitoPublicoId?: number | null;

  @TextoMayusculas()
  @RequeridoSi(esPublico, 'El nombre del ente público es obligatorio')
  @IsString()
  @MaxLength(255)
  entePublico?: string | null;

  @TextoMayusculas()
  @RequeridoSi(esPublico, 'El área de adscripción es obligatoria')
  @IsString()
  @MaxLength(255)
  areaAdscripcion?: string | null;

  @TextoMayusculas()
  @RequeridoSi(esPublico, 'El empleo, cargo o comisión es obligatorio')
  @IsString()
  @MaxLength(255)
  cargoComision?: string | null;

  // ----- Sector privado / otro -----

  @RequeridoSi(esPrivado, 'El tipo de empleador es obligatorio')
  @IdCatalogo('El tipo de empleador no es válido')
  regimenFiscalId?: number | null;

  @TextoMayusculas()
  @RequeridoSi(esPrivado, 'El nombre del empleador es obligatorio')
  @IsString()
  @MaxLength(255)
  nombreEmpresa?: string | null;

  @TextoMayusculas()
  @RequeridoSi(esPrivado, 'El RFC es obligatorio')
  @Matches(RFC_AMBOS, { message: MENSAJE_RFC_AMBOS })
  rfc?: string | null;

  @TextoMayusculas()
  @RequeridoSi(esPrivado, 'El área es obligatoria')
  @IsString()
  @MaxLength(255)
  area?: string | null;

  @TextoMayusculas()
  @RequeridoSi(esPrivado, 'El puesto es obligatorio')
  @IsString()
  @MaxLength(255)
  puesto?: string | null;

  @RequeridoSi(esPrivado, 'El sector al que pertenece es obligatorio')
  @IdCatalogo('El sector no es válido')
  sectorId?: number | null;

  @TextoMayusculas()
  @RequeridoSi(
    (o: ExperienciaLaboralDto) =>
      esPrivado(o) && Number(o.sectorId) === SECTOR_OTRO,
    'Especifique el sector al que pertenece',
  )
  @IsString()
  @MaxLength(255)
  especifiqueOtroSector?: string | null;

  // ----- Todos los ámbitos -----

  // Con el ámbito 4 no se pide función principal (como el viejo: solo fechas y lugar).
  @TextoMayusculas()
  @RequeridoSi(
    (o: ExperienciaLaboralDto) =>
      Number(o.ambitoSectorId) !== AMBITO_NO_DISPONIBLE,
    'La función principal es obligatoria',
  )
  @IsString({ message: 'La función principal es obligatoria' })
  @MaxLength(1000)
  funcionPrincipal?: string | null;

  @RequeridoSi(() => true, 'La fecha de ingreso al puesto es obligatoria')
  @FechaHasta('La fecha de ingreso no es válida o es futura')
  fechaIngreso!: string;

  @RequeridoSi(() => true, 'La fecha de egreso es obligatoria')
  @FechaHasta('La fecha de egreso no es válida o es futura')
  fechaEgreso!: string;

  @IdCatalogo('El lugar donde se ubica es obligatorio')
  lugaresUbicacionId!: number;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(1000)
  observaciones?: string | null;
}
