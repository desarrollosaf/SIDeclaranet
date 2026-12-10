import { IsString, Matches, MaxLength } from 'class-validator';
import { TextoMayusculas } from './transformaciones';
import {
  FechaIso,
  IdCatalogo,
  MENSAJE_RFC_FISICA,
  Opcional,
  RFC_FISICA,
  RequeridoSi,
} from './validadores';
import {
  MAXIMO_OBSERVACIONES,
  MAXIMO_TEXTO,
  MENSAJE_NOMBRE,
  NOMBRE_PERSONA,
  PATRON_CURP_INTERESES,
} from './intereses-b.comun';

// Ids fijos del sistema viejo: parentesco_relaciones 19 no se ofrece y 23 «otro»;
// respuestas 2 «no» (no es ciudadano extranjero, así que lleva CURP).
export const PARENTESCO_NO_OFRECIDO = 19;
export const PARENTESCO_OTRO = 23;
export const RESPUESTA_NO = 2;
// ambitos_sectores 1 «público»: único ámbito que ofrece el formulario.
export const AMBITO_PUBLICO = 1;

// Intereses personales: como interesesPersonales/form.blade.php (datos del familiar y su
// actividad laboral en el sector público, que se guarda en experiencias_laborales).
export class InteresPersonalDto {
  @TextoMayusculas()
  @IsString({ message: 'El nombre es obligatorio' })
  @Matches(NOMBRE_PERSONA, { message: MENSAJE_NOMBRE })
  nombre!: string;

  @TextoMayusculas()
  @IsString({ message: 'El primer apellido es obligatorio' })
  @Matches(NOMBRE_PERSONA, { message: MENSAJE_NOMBRE })
  primerApellido!: string;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @Matches(NOMBRE_PERSONA, { message: MENSAJE_NOMBRE })
  segundoApellido?: string | null;

  @FechaIso('La fecha de nacimiento no es válida')
  fechaNacimiento!: string;

  @TextoMayusculas()
  @IsString({ message: 'El RFC es obligatorio' })
  @Matches(RFC_FISICA, { message: MENSAJE_RFC_FISICA })
  rfc!: string;

  @IdCatalogo('El parentesco o relación es obligatorio')
  parentescoRelacionesId!: number;

  @RequeridoSi(
    (o: InteresPersonalDto) => o.parentescoRelacionesId === PARENTESCO_OTRO,
    'Especifique la relación',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  otroEspecifique?: string | null;

  @IdCatalogo('Indique si es ciudadano extranjero')
  respuestasId!: number;

  @RequeridoSi(
    (o: InteresPersonalDto) => o.respuestasId === RESPUESTA_NO,
    'La CURP es obligatoria',
  )
  @TextoMayusculas()
  @IsString()
  @Matches(PATRON_CURP_INTERESES, { message: 'La CURP no es válida' })
  curp?: string | null;

  // Actividad laboral.
  @IdCatalogo('El ámbito / sector es obligatorio')
  ambitoSectorId!: number;

  @IdCatalogo('El nivel / orden de gobierno es obligatorio')
  nivelOrdenGobiernoId!: number;

  @IdCatalogo('El ámbito público es obligatorio')
  ambitoPublicoId!: number;

  @TextoMayusculas()
  @IsString({ message: 'El nombre del ente público es obligatorio' })
  @MaxLength(MAXIMO_TEXTO, {
    message: 'El nombre del ente público es muy largo',
  })
  entePublico!: string;

  @TextoMayusculas()
  @IsString({ message: 'El área de adscripción es obligatoria' })
  @MaxLength(MAXIMO_TEXTO, { message: 'El área de adscripción es muy larga' })
  areaAdscripcion!: string;

  @TextoMayusculas()
  @IsString({ message: 'El empleo, cargo o comisión es obligatorio' })
  @MaxLength(MAXIMO_TEXTO, {
    message: 'El empleo, cargo o comisión es muy largo',
  })
  cargoComision!: string;

  @TextoMayusculas()
  @IsString({ message: 'La función principal es obligatoria' })
  @MaxLength(MAXIMO_OBSERVACIONES, {
    message: 'La función principal es muy larga',
  })
  funcionPricipal!: string;

  @FechaIso('La fecha de ingreso no es válida')
  fechaIngreso!: string;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_OBSERVACIONES)
  observaciones?: string | null;
}
