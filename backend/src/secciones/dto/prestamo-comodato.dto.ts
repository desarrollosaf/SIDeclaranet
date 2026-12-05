import { IsInt, Matches, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import { TextoMayusculas } from './transformaciones';
import { IdCatalogo, Opcional, RequeridoSi } from './validadores';
import {
  DomicilioPersonaDto,
  PATRON_RFC_FISICA,
  TextoCorto,
} from './personas-comunes.dto';

export const BIEN_INMUEBLE = 2; // tipo_bien_enajenacion_bienes.id
export const BIEN_VEHICULO = 3;
export const TIPO_INMUEBLE_OTRO = 9; // tipo_inmuebles.id "otros (especifique)"
export const TIPO_VEHICULO_OTRO = 4; // tipo_vehiculos.id "otros (especifique)"
export const RELACION_OTRO = 20; // relacion_transmisores.id "otro (especifique)"
const REGISTRO_MEXICO = 1; // lugar_donde_resides.id
const REGISTRO_EXTRANJERO = 2;
const PERSONA_FISICA = 1; // regimen_fiscal.id
const PERSONA_MORAL = 2;

const PATRON_TEXTO_VEHICULO = /^[A-ZÀ-ÖØ-ÞĀ-ž ,.'-]{2,48}$/;
const PATRON_ALFANUM_VEHICULO = /^[A-ZÀ-ÖØ-ÞĀ-ž0-9 .-]{2,48}$/;

const esVehiculo = (o: PrestamoComodatoDto) => o.tipoBienId === BIEN_VEHICULO;
const esInmueble = (o: PrestamoComodatoDto) => o.tipoBienId === BIEN_INMUEBLE;

// Préstamo o comodato por terceros. El formulario cambia según el bien: inmueble (tipo,
// ubicación y domicilio) o vehículo (datos del vehículo, dónde está registrado, dueño y relación).
export class PrestamoComodatoDto extends DomicilioPersonaDto {
  /** El domicilio es el del inmueble: 1 = México, 2 = extranjero. */
  override tipoDomicilio(): number | null {
    return this.tipoBienId === BIEN_INMUEBLE
      ? (this.ubicacionInmuebleId ?? null)
      : null;
  }

  @IdCatalogo('El tipo de bien en préstamo es obligatorio')
  tipoBienId!: number;

  // ----- Inmueble -----
  @RequeridoSi(esInmueble, 'El tipo de inmueble es obligatorio')
  @IdCatalogo('El tipo de inmueble no es válido')
  tipoInmuebleId?: number | null;

  @RequeridoSi(
    (o: PrestamoComodatoDto) =>
      esInmueble(o) && o.tipoInmuebleId === TIPO_INMUEBLE_OTRO,
    'Especifique el tipo de inmueble',
  )
  @TextoCorto(255)
  tipoInmueble?: string | null;

  @RequeridoSi(esInmueble, 'La ubicación del inmueble es obligatoria')
  @IdCatalogo('La ubicación del inmueble no es válida')
  ubicacionInmuebleId?: number | null;

  // ----- Vehículo -----
  @RequeridoSi(esVehiculo, 'El tipo de vehículo es obligatorio')
  @IdCatalogo('El tipo de vehículo no es válido')
  tipoVehiculoId?: number | null;

  @RequeridoSi(
    (o: PrestamoComodatoDto) =>
      esVehiculo(o) && o.tipoVehiculoId === TIPO_VEHICULO_OTRO,
    'Especifique el tipo de vehículo',
  )
  @TextoCorto(255)
  otroVehiculo?: string | null;

  @RequeridoSi(esVehiculo, 'La marca es obligatoria')
  @TextoMayusculas()
  @Matches(PATRON_TEXTO_VEHICULO, { message: 'La marca no es válida' })
  vMarca?: string | null;

  @RequeridoSi(esVehiculo, 'El modelo es obligatorio')
  @TextoMayusculas()
  @Matches(PATRON_ALFANUM_VEHICULO, { message: 'El modelo no es válido' })
  vModelo?: string | null;

  @RequeridoSi(esVehiculo, 'El año es obligatorio')
  @Transform(({ value }: { value: unknown }) =>
    value === '' || value == null ? null : Number(value),
  )
  @IsInt({ message: 'El año no es válido' })
  @Min(1, { message: 'El año no es válido' })
  vAno?: number | null;

  @RequeridoSi(esVehiculo, 'El número de serie o registro es obligatorio')
  @TextoMayusculas()
  @Matches(PATRON_ALFANUM_VEHICULO, {
    message: 'El número de serie o registro no es válido',
  })
  vNumSerie?: string | null;

  // ¿Dónde se encuentra registrado? (1 México, 2 extranjero)
  @RequeridoSi(esVehiculo, 'Indique dónde se encuentra registrado')
  @IdCatalogo('El lugar de registro no es válido')
  lugarRegistro?: number | null;

  @RequeridoSi(
    (o: PrestamoComodatoDto) =>
      esVehiculo(o) && o.lugarRegistro === REGISTRO_MEXICO,
    'La entidad federativa es obligatoria',
  )
  @IdCatalogo('La entidad federativa no es válida')
  entidadesId?: number | null;

  @RequeridoSi(
    (o: PrestamoComodatoDto) =>
      esVehiculo(o) && o.lugarRegistro === REGISTRO_EXTRANJERO,
    'El país es obligatorio',
  )
  @TextoCorto(255)
  vehiculoPais?: string | null;

  // Dueño o titular: persona física (1) o moral (2).
  @RequeridoSi(esVehiculo, 'El dueño o titular es obligatorio')
  @IdCatalogo('El tipo de dueño o titular no es válido')
  tipoDePersona?: number | null;

  @RequeridoSi(
    (o: PrestamoComodatoDto) =>
      esVehiculo(o) && o.tipoDePersona === PERSONA_FISICA,
    'El nombre del dueño es obligatorio',
  )
  @TextoCorto(255)
  vNombreFisica?: string | null;

  @Opcional()
  @TextoMayusculas()
  @Matches(PATRON_RFC_FISICA, {
    message: 'El RFC debe tener 10 o 13 caracteres (p. ej. XAXX010101XXX)',
  })
  vRfcFisica?: string | null;

  @RequeridoSi(
    (o: PrestamoComodatoDto) =>
      esVehiculo(o) && o.tipoDePersona === PERSONA_MORAL,
    'El nombre del titular es obligatorio',
  )
  @TextoCorto(255)
  vNombreMoral?: string | null;

  @RequeridoSi(
    (o: PrestamoComodatoDto) =>
      esVehiculo(o) && o.tipoDePersona === PERSONA_MORAL,
    'El RFC del titular es obligatorio',
  )
  @TextoMayusculas()
  @Matches(/^[A-Z&Ñ]{3}\d{6}[A-Z0-9]{3}$/, {
    message: 'El RFC de persona moral debe tener 12 caracteres',
  })
  vRfcMoral?: string | null;

  @RequeridoSi(esVehiculo, 'La relación con el dueño o titular es obligatoria')
  @IdCatalogo('La relación con el dueño o titular no es válida')
  relacionDuenoTitularId?: number | null;

  @RequeridoSi(
    (o: PrestamoComodatoDto) =>
      esVehiculo(o) && o.relacionDuenoTitularId === RELACION_OTRO,
    'Especifique la relación',
  )
  @TextoCorto(255)
  especifiqueRelacionTitular?: string | null;

  @Opcional()
  @TextoCorto(2000)
  observaciones?: string | null;
}
