import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { RESPUESTA_SI } from '../constantes-patrimonial';
import { TextoLimpio, TextoMayusculas } from './transformaciones';
import { FechaHasta } from './validadores-patrimonial';
import { IdCatalogo, Opcional, RequeridoSi } from './validadores';

const conOtroEmpleo = (o: EmpleoDto) => Number(o.respuestaId) === RESPUESTA_SI;
const MSG_TELEFONO = 'El teléfono de oficina debe tener 10 dígitos';
const MSG_EXTENSION = 'La extensión debe tener de 1 a 6 dígitos.';
const MSG_CP = 'El código postal debe tener 5 dígitos';

// Datos del empleo, cargo o comisión del declarante y, si aplica, su otro empleo público.
export class EmpleoDto {
  @TextoMayusculas()
  @IsString({ message: 'La función principal es obligatoria' })
  @IsNotEmpty({ message: 'La función principal es obligatoria' })
  @MaxLength(1000)
  funcionPrincipal!: string;

  @TextoLimpio()
  @IsString({ message: MSG_TELEFONO })
  @Matches(/^\d{10}$/, { message: MSG_TELEFONO })
  telefonoOficina!: string;

  @Opcional()
  @TextoLimpio()
  @Matches(/^\d{1,6}$/, { message: MSG_EXTENSION })
  extension?: string | null;

  @TextoMayusculas()
  @IsString({ message: 'La calle es obligatoria' })
  @IsNotEmpty({ message: 'La calle es obligatoria' })
  @MaxLength(255)
  calle!: string;

  @TextoMayusculas()
  @IsString({ message: 'El número exterior es obligatorio' })
  @IsNotEmpty({ message: 'El número exterior es obligatorio' })
  @MaxLength(255)
  numeroExterior!: string;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(255)
  numeroInterior?: string | null;

  @IdCatalogo('La entidad federativa es obligatoria')
  entidadId!: number;

  @IdCatalogo('El municipio o alcaldía es obligatorio')
  municipioId!: number;

  @TextoMayusculas()
  @IsString({ message: 'La colonia o localidad es obligatoria' })
  @IsNotEmpty({ message: 'La colonia o localidad es obligatoria' })
  @MaxLength(255)
  colonia!: string;

  @TextoLimpio()
  @IsString({ message: MSG_CP })
  @Matches(/^\d{5}$/, { message: MSG_CP })
  codigoPostal!: string;

  // ¿Cuenta con otro empleo? Solo se pide fuera de la declaración inicial (lo valida el manejador).
  @Opcional()
  @IdCatalogo('La respuesta no es válida')
  respuestaId?: number | null;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(1000)
  aclaraciones?: string | null;

  // ----- Otro empleo, cargo o comisión en el servicio público (respuesta = SÍ) -----

  @RequeridoSi(conOtroEmpleo, 'El nivel / orden de gobierno es obligatorio')
  @IdCatalogo('El nivel / orden de gobierno no es válido')
  otroNivelGobiernoId?: number | null;

  @RequeridoSi(conOtroEmpleo, 'El ámbito público es obligatorio')
  @IdCatalogo('El ámbito público no es válido')
  otroAmbitoPublicoId?: number | null;

  @TextoMayusculas()
  @RequeridoSi(conOtroEmpleo, 'El nombre del ente público es obligatorio')
  @IsString()
  @MaxLength(255)
  otroEntePublico?: string | null;

  @TextoMayusculas()
  @RequeridoSi(conOtroEmpleo, 'El área de adscripción es obligatoria')
  @IsString()
  @MaxLength(255)
  otroAreaAdscripcion?: string | null;

  @TextoMayusculas()
  @RequeridoSi(conOtroEmpleo, 'El empleo, cargo o comisión es obligatorio')
  @IsString()
  @MaxLength(255)
  otroCargoComision?: string | null;

  @RequeridoSi(conOtroEmpleo, 'Indique si está contratado por honorarios')
  @IdCatalogo('La respuesta de honorarios no es válida')
  otroHonorariosId?: number | null;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(255)
  otroNivel?: string | null;

  @RequeridoSi(conOtroEmpleo, 'La fecha de ingreso al puesto es obligatoria')
  @FechaHasta('La fecha de ingreso no es válida o es futura')
  otroFechaIngreso?: string | null;

  @TextoMayusculas()
  @RequeridoSi(conOtroEmpleo, 'La función principal es obligatoria')
  @IsString()
  @MaxLength(1000)
  otroFuncionPrincipal?: string | null;

  @TextoLimpio()
  @RequeridoSi(conOtroEmpleo, 'El teléfono de oficina es obligatorio')
  @Matches(/^\d{10}$/, { message: MSG_TELEFONO })
  otroTelefonoOficina?: string | null;

  @TextoLimpio()
  @RequeridoSi(conOtroEmpleo, 'La extensión es obligatoria')
  @Matches(/^\d{1,6}$/, { message: MSG_EXTENSION })
  otroExtension?: string | null;

  @TextoMayusculas()
  @RequeridoSi(conOtroEmpleo, 'La calle es obligatoria')
  @IsString()
  @MaxLength(255)
  otroCalle?: string | null;

  @TextoMayusculas()
  @RequeridoSi(conOtroEmpleo, 'El número exterior es obligatorio')
  @IsString()
  @MaxLength(255)
  otroNumExt?: string | null;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(255)
  otroNumInt?: string | null;

  @RequeridoSi(conOtroEmpleo, 'La entidad federativa es obligatoria')
  @IdCatalogo('La entidad federativa no es válida')
  otroEntidadId?: number | null;

  @RequeridoSi(conOtroEmpleo, 'El municipio o alcaldía es obligatorio')
  @IdCatalogo('El municipio o alcaldía no es válido')
  otroMunicipioId?: number | null;

  @TextoMayusculas()
  @RequeridoSi(conOtroEmpleo, 'La colonia o localidad es obligatoria')
  @IsString()
  @MaxLength(255)
  otroColonia?: string | null;

  @TextoLimpio()
  @RequeridoSi(conOtroEmpleo, 'El código postal es obligatorio')
  @Matches(/^\d{5}$/, { message: MSG_CP })
  otroCodigoPostal?: string | null;
}
