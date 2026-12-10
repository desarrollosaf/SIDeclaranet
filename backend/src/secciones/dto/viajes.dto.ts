import { IsString, Matches, MaxLength } from 'class-validator';
import { TextoMayusculas } from './transformaciones';
import {
  FechaIso,
  IdCatalogo,
  MENSAJE_RFC_FISICA,
  Opcional,
  RFC_FISICA,
  RFC_MORAL,
  RequeridoSi,
} from './validadores';
import {
  Entero,
  MAXIMO_OBSERVACIONES,
  MAXIMO_TEXTO,
  MENSAJE_NOMBRE,
  NOMBRE_PERSONA,
  PERSONA_FISICA,
} from './intereses-b.comun';

// Ids fijos del sistema viejo: parentesco_relaciones 19 no se ofrece y 23 «otro»;
// ambitos_sectores 1 público, 2 privado, 4 no se ofrece (el resto es «otro»);
// sectores 17 «otro»; motivo_viajes 5 «otro».
export const PARENTESCO_NO_OFRECIDO_VIAJE = 19;
export const PARENTESCO_OTRO_VIAJE = 23;
export const AMBITO_PUBLICO_VIAJE = 1;
export const AMBITO_PRIVADO_VIAJE = 2;
export const AMBITO_NO_OFRECIDO_VIAJE = 4;
export const SECTOR_OTRO_VIAJE = 17;
export const MOTIVO_OTRO_VIAJE = 5;

const esOtroAmbito = (o: ViajeDto) =>
  o.ambitoTerceroId !== AMBITO_PUBLICO_VIAJE &&
  o.ambitoTerceroId !== AMBITO_PRIVADO_VIAJE;

// Viajes financiados por terceros: como viajes/form.blade.php. El tercero es persona física o
// moral y su ámbito público, privado u otro; cada uno pide sus propios campos.
export class ViajeDto {
  // Beneficiario del viaje.
  @TextoMayusculas()
  @IsString({ message: 'El nombre del beneficiario es obligatorio' })
  @Matches(NOMBRE_PERSONA, { message: MENSAJE_NOMBRE })
  nombrePariente!: string;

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
  cumpleanosPariente!: string;

  @TextoMayusculas()
  @IsString({ message: 'El RFC del beneficiario es obligatorio' })
  @Matches(RFC_FISICA, { message: MENSAJE_RFC_FISICA })
  rfcPariente!: string;

  @IdCatalogo('La relación con el declarante es obligatoria')
  tipoResponsableId!: number;

  @RequeridoSi(
    (o: ViajeDto) => o.tipoResponsableId === PARENTESCO_OTRO_VIAJE,
    'Especifique la relación',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especifiqueOtroResponsable?: string | null;

  // Tercero que financia el viaje.
  @IdCatalogo('El tipo del tercero es obligatorio')
  tipoTerceroId!: number;

  @RequeridoSi(
    (o: ViajeDto) => o.tipoTerceroId === PERSONA_FISICA,
    'El nombre del tercero es obligatorio',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombreTercero?: string | null;

  @RequeridoSi(
    (o: ViajeDto) => o.tipoTerceroId !== PERSONA_FISICA,
    'La razón social del tercero es obligatoria',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  razonSocialTercero?: string | null;

  // RFC del tercero: de persona física (10 o 13) o moral (12) según el tipo; se valida en el
  // manejador (columnas) porque el patrón depende de otro campo.
  @TextoMayusculas()
  @IsString({ message: 'El RFC del tercero es obligatorio' })
  @MaxLength(13, { message: 'El RFC del tercero no es válido' })
  rfcTercero!: string;

  @IdCatalogo('El ámbito al que pertenece el tercero es obligatorio')
  ambitoTerceroId!: number;

  @RequeridoSi(esOtroAmbito, 'Especifique el ámbito')
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especifiqueAmbito?: string | null;

  // Ámbito público.
  @RequeridoSi(
    (o: ViajeDto) => o.ambitoTerceroId === AMBITO_PUBLICO_VIAJE,
    'El nivel / orden de gobierno es obligatorio',
  )
  @IdCatalogo('El nivel / orden de gobierno no es válido')
  nivelGobiernoId?: number | null;

  @RequeridoSi(
    (o: ViajeDto) => o.ambitoTerceroId === AMBITO_PUBLICO_VIAJE,
    'El nombre del ente público es obligatorio',
  )
  @IdCatalogo('El nombre del ente público no es válido')
  nombreEntePublicoId?: number | null;

  @RequeridoSi(
    (o: ViajeDto) => o.ambitoTerceroId === AMBITO_PUBLICO_VIAJE,
    'El nombre de adscripción es obligatorio',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombreAdscripcion?: string | null;

  @RequeridoSi(
    (o: ViajeDto) => o.ambitoTerceroId === AMBITO_PUBLICO_VIAJE,
    'El empleo, cargo o comisión es obligatorio',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  empleoCargo?: string | null;

  // Ámbito privado.
  @RequeridoSi(
    (o: ViajeDto) => o.ambitoTerceroId === AMBITO_PRIVADO_VIAJE,
    'El sector productivo es obligatorio',
  )
  @IdCatalogo('El sector productivo no es válido')
  sectorProductivoId?: number | null;

  @RequeridoSi(
    (o: ViajeDto) =>
      o.ambitoTerceroId === AMBITO_PRIVADO_VIAJE &&
      o.sectorProductivoId === SECTOR_OTRO_VIAJE,
    'Especifique el sector',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especifiqueSector?: string | null;

  // Viaje.
  @IdCatalogo('El lugar del viaje es obligatorio')
  lugarViajeId!: number;

  @IdCatalogo('El motivo del viaje es obligatorio')
  motivoViajeId!: number;

  @RequeridoSi(
    (o: ViajeDto) => o.motivoViajeId === MOTIVO_OTRO_VIAJE,
    'Especifique el motivo del viaje',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especifiqueOtroMotivo?: string | null;

  @Entero('El monto del viaje no es válido (solo enteros, hasta 9 dígitos)')
  montoViaje!: number;

  @IdCatalogo('El tipo de moneda es obligatorio')
  tipoMonedaId!: number;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_OBSERVACIONES)
  observacionesViajes?: string | null;
}

// Patrones del RFC del tercero (los usa el manejador según el tipo de persona).
export const PATRON_RFC_TERCERO = { fisica: RFC_FISICA, moral: RFC_MORAL };
