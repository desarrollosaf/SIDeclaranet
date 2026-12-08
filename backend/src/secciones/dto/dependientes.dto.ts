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
const PUBLICO = 1;
const PRIVADO = 2;
const OTRO = 3;
const MORAL = 2;
const SECTOR_OTRO = 17;

const esPublico = (o: DependienteDto) => o.ambitoSectorId === PUBLICO;
const esPrivado = (o: DependienteDto) =>
  o.ambitoSectorId === PRIVADO || o.ambitoSectorId === OTRO;
const hayActividad = (o: DependienteDto) => esPublico(o) || esPrivado(o);

// Parentesco del dependiente: catálogo relacion_transmisores (como el formulario viejo, el PDF y
// los registros guardados), donde «otro (especifique)» es el 20.
export const RELACION_DEPENDIENTE_OTRO = 20;

// Dependiente económico (sección múltiple): datos personales, domicilio (si no habita con el
// declarante) y actividad laboral pública, privada u otra (o ninguna).
export class DependienteDto extends DomicilioPersonaDto {
  override tipoDomicilio(): number | null {
    if (this.respuestaId !== RESPUESTA_NO) return null;
    if (this.lugarResidenciaId === 1) return 1;
    if (this.lugarResidenciaId === 2) return 2;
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

  @Opcional()
  @TextoMayusculas()
  @Matches(PATRON_RFC_FISICA, {
    message: 'El RFC debe tener 10 o 13 caracteres (p. ej. XAXX010101XXX)',
  })
  rfc?: string | null;

  @IdCatalogo('El parentesco o relación con el declarante es obligatorio')
  relacionTransmisorId!: number;

  @RequeridoSi(
    (o: DependienteDto) => o.relacionTransmisorId === RELACION_DEPENDIENTE_OTRO,
    'Especifique el parentesco',
  )
  @TextoCorto(255)
  relacionTransmisor?: string | null;

  // ¿Es ciudadano extranjero? (1 mexicano, 2 extranjero).
  @IdCatalogo('Indique si es ciudadano extranjero')
  lugarUbicacionId!: number;

  @RequeridoSi(
    (o: DependienteDto) => o.lugarUbicacionId === MEXICANO,
    'La CURP es obligatoria',
  )
  @TextoMayusculas()
  @Matches(PATRON_CURP, { message: 'La CURP no es válida' })
  curp?: string | null;

  // ¿Habita en el domicilio del declarante? (1 sí, 2 no).
  @IdCatalogo('Indique si habita en el domicilio del declarante')
  respuestaId!: number;

  @RequeridoSi(
    (o: DependienteDto) => o.respuestaId === RESPUESTA_NO,
    'El lugar donde reside es obligatorio',
  )
  @IdCatalogo('El lugar donde reside no es válido')
  lugarResidenciaId?: number | null;

  // ----- Actividad laboral -----
  @IdCatalogo('El sector laboral es obligatorio')
  ambitoSectorId!: number;

  @RequeridoSi(hayActividad, 'El salario mensual neto es obligatorio')
  @EnteroMonto('El salario mensual neto debe ser un número entero')
  salarioMensualNeto?: number | null;

  @RequeridoSi(hayActividad, 'La fecha de ingreso es obligatoria')
  @FechaPasada('La fecha de ingreso no es válida')
  fechaIngreso?: string | null;

  // Público
  @RequeridoSi(esPublico, 'El nivel / orden de gobierno es obligatorio')
  @IdCatalogo('El nivel / orden de gobierno no es válido')
  nivelOrdenGobiernoId?: number | null;

  @RequeridoSi(esPublico, 'El ámbito público es obligatorio')
  @IdCatalogo('El ámbito público no es válido')
  ambitoPublicoId?: number | null;

  @RequeridoSi(esPublico, 'El nombre del ente público es obligatorio')
  @TextoCorto(255)
  entePublico?: string | null;

  @RequeridoSi(esPublico, 'El área de adscripción es obligatoria')
  @TextoCorto(199)
  areaAdscripcion?: string | null;

  @RequeridoSi(esPublico, 'El empleo, cargo o comisión es obligatorio')
  @TextoCorto(199)
  cargoComision?: string | null;

  @RequeridoSi(esPublico, 'La función principal es obligatoria')
  @TextoCorto(2000)
  funcionPricipal?: string | null;

  // Privado / otro
  @RequeridoSi(esPrivado, 'El tipo de empleador es obligatorio')
  @IdCatalogo('El tipo de empleador no es válido')
  regimenFiscalId?: number | null;

  @RequeridoSi(esPrivado, 'El nombre del empleador es obligatorio')
  @TextoCorto(255)
  nombreEmpresa?: string | null;

  // Persona moral: obligatorio; persona física: opcional (10 a 13 caracteres).
  @RequeridoSi(
    (o: DependienteDto) => esPrivado(o) && o.regimenFiscalId === MORAL,
    'El RFC del empleador es obligatorio',
  )
  @TextoMayusculas()
  @Matches(/^[A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{0,3}$/, {
    message: 'El RFC del empleador no es válido',
  })
  empleadorRfc?: string | null;

  @RequeridoSi(esPrivado, 'El empleo o cargo es obligatorio')
  @TextoCorto(255)
  puesto?: string | null;

  @RequeridoSi(esPrivado, 'El sector al que pertenece es obligatorio')
  @IdCatalogo('El sector no es válido')
  sectorId?: number | null;

  @RequeridoSi(
    (o: DependienteDto) => esPrivado(o) && o.sectorId === SECTOR_OTRO,
    'Especifique el sector',
  )
  @TextoCorto(255)
  sector?: string | null;

  // ¿Es proveedor o contratista del gobierno? (respuestas: 1 sí, 2 no).
  @RequeridoSi(esPrivado, 'Indique si es proveedor o contratista del gobierno')
  @IdCatalogo('La respuesta no es válida')
  proveedorGobiernoId?: number | null;

  @Opcional()
  @TextoCorto(2000)
  observaciones?: string | null;
}
