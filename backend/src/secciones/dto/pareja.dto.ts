import { IsNotEmpty, IsString, Matches } from 'class-validator';
import { TextoMayusculas } from './transformaciones';
import { IdCatalogo, Opcional, RequeridoSi } from './validadores';
import {
  DomicilioPersonaDto,
  EnteroMonto,
  FechaPasada,
  PATRON_CURP,
  PATRON_NOMBRE_PERSONA,
  PATRON_RFC_FISICA,
  TextoCorto,
} from './personas-comunes.dto';

const MEXICANO = 1; // extranjeros.id: la CURP solo aplica a ciudadanos mexicanos
const RESPUESTA_NO = 2;
const LUGAR_MEXICO = 1;
const LUGAR_EXTRANJERO = 2;

// Datos de la pareja (única por declaración). Domicilio solo si no habita con el declarante.
export class ParejaDto extends DomicilioPersonaDto {
  override tipoDomicilio(): number | null {
    if (this.respuestaDomicilioId !== RESPUESTA_NO) return null;
    if (this.lugarResideId === LUGAR_MEXICO) return 1;
    if (this.lugarResideId === LUGAR_EXTRANJERO) return 2;
    return null;
  }

  @TextoMayusculas()
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @Matches(PATRON_NOMBRE_PERSONA, { message: 'El nombre no es válido' })
  nombre!: string;

  @TextoMayusculas()
  @IsString({ message: 'El primer apellido es obligatorio' })
  @IsNotEmpty({ message: 'El primer apellido es obligatorio' })
  @Matches(PATRON_NOMBRE_PERSONA, {
    message: 'El primer apellido no es válido',
  })
  primerApellido!: string;

  @Opcional()
  @TextoMayusculas()
  @Matches(PATRON_NOMBRE_PERSONA, {
    message: 'El segundo apellido no es válido',
  })
  segundoApellido?: string | null;

  @FechaPasada('La fecha de nacimiento no es válida')
  fechaNacimiento!: string;

  @TextoMayusculas()
  @IsString({ message: 'El RFC es obligatorio' })
  @IsNotEmpty({ message: 'El RFC es obligatorio' })
  @Matches(PATRON_RFC_FISICA, {
    message: 'El RFC debe tener 10 o 13 caracteres (p. ej. XAXX010101XXX)',
  })
  rfcPareja!: string;

  @IdCatalogo('La relación con el declarante es obligatoria')
  relacionId!: number;

  // ¿Es ciudadano extranjero? (1 mexicano, 2 extranjero).
  @IdCatalogo('Indique si es ciudadano extranjero')
  ciudadanoId!: number;

  @RequeridoSi(
    (o: ParejaDto) => o.ciudadanoId === MEXICANO,
    'La CURP es obligatoria',
  )
  @TextoMayusculas()
  @Matches(PATRON_CURP, { message: 'La CURP no es válida' })
  curp?: string | null;

  @IdCatalogo('Indique si es dependiente económico')
  respuestaDependienteId!: number;

  @IdCatalogo('Indique si habita en el domicilio del declarante')
  respuestaDomicilioId!: number;

  @RequeridoSi(
    (o: ParejaDto) => o.respuestaDomicilioId === RESPUESTA_NO,
    'El lugar donde reside es obligatorio',
  )
  @IdCatalogo('El lugar donde reside no es válido')
  lugarResideId?: number | null;

  @Opcional()
  @TextoCorto(2000)
  observaciones?: string | null;
}

// Empleo de la pareja (lista anidada). Público: ente, área, cargo, función, salario y fecha.
// Privado u otro: tipo de empleador, empresa, puesto, RFC (solo moral), sector, salario y proveedor.
const PUBLICO = 1;
const PRIVADO = 2;
const OTRO = 3;
const MORAL = 2;
const SECTOR_OTRO = 17;

const esPrivado = (o: EmpleoParejaDto) =>
  o.ambitoSectorId === PRIVADO || o.ambitoSectorId === OTRO;

export class EmpleoParejaDto {
  @IdCatalogo('La actividad laboral es obligatoria')
  ambitoSectorId!: number;

  // ----- Compartidos (público y privado) -----
  @RequeridoSi(
    (o: EmpleoParejaDto) => o.ambitoSectorId != null,
    'El salario mensual neto es obligatorio',
  )
  @EnteroMonto('El salario mensual neto debe ser un número entero')
  salarioMensualNeto?: number | null;

  @RequeridoSi(
    (o: EmpleoParejaDto) => o.ambitoSectorId != null,
    'La fecha de ingreso es obligatoria',
  )
  @FechaPasada('La fecha de ingreso no es válida')
  fechaIngreso?: string | null;

  // ----- Público -----
  @RequeridoSi(
    (o: EmpleoParejaDto) => o.ambitoSectorId === PUBLICO,
    'El nombre del ente público es obligatorio',
  )
  @TextoCorto(255)
  entePublico?: string | null;

  @RequeridoSi(
    (o: EmpleoParejaDto) => o.ambitoSectorId === PUBLICO,
    'El área de adscripción es obligatoria',
  )
  @TextoCorto(255)
  areaAdscripcion?: string | null;

  @RequeridoSi(
    (o: EmpleoParejaDto) => o.ambitoSectorId === PUBLICO,
    'El empleo, cargo o comisión es obligatorio',
  )
  @TextoCorto(255)
  cargoComision?: string | null;

  @RequeridoSi(
    (o: EmpleoParejaDto) => o.ambitoSectorId === PUBLICO,
    'La función principal es obligatoria',
  )
  @TextoCorto(2000)
  funcionPricipal?: string | null;

  // ----- Privado / otro -----
  @RequeridoSi(esPrivado, 'El tipo de empleador es obligatorio')
  @IdCatalogo('El tipo de empleador no es válido')
  regimenFiscalId?: number | null;

  @RequeridoSi(
    esPrivado,
    'El nombre de la empresa, sociedad o asociación es obligatorio',
  )
  @TextoCorto(255)
  nombreEmpresa?: string | null;

  @RequeridoSi(esPrivado, 'El empleo o cargo es obligatorio')
  @TextoCorto(255)
  puesto?: string | null;

  // Persona moral: 12 caracteres obligatorios. Persona física: opcional (10 a 13).
  @RequeridoSi(
    (o: EmpleoParejaDto) => esPrivado(o) && o.regimenFiscalId === MORAL,
    'El RFC es obligatorio',
  )
  @TextoMayusculas()
  @Matches(/^[A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{0,3}$/, {
    message: 'El RFC no es válido',
  })
  rfc?: string | null;

  @RequeridoSi(esPrivado, 'El sector al que pertenece es obligatorio')
  @IdCatalogo('El sector no es válido')
  sectorId?: number | null;

  @RequeridoSi(
    (o: EmpleoParejaDto) => esPrivado(o) && o.sectorId === SECTOR_OTRO,
    'Especifique el sector',
  )
  @TextoCorto(255)
  especifiqueOtroSector?: string | null;

  @RequeridoSi(esPrivado, 'Indique si es proveedor o contratista del gobierno')
  @IdCatalogo('La respuesta no es válida')
  respuestaProveedorId?: number | null;
}
