import { IsNotEmpty, Matches } from 'class-validator';
import { TextoMayusculas } from './transformaciones';
import { AnioVehiculo } from './validadores-patrimonial';
import {
  ADQUISICION_SIN_PAGO,
  RELACION_OTRO,
  RfcFisica,
  RfcMoral,
  TextoLibre,
  TIPO_PERSONA_FISICA,
  TIPO_PERSONA_MORAL,
  TITULAR_TERCERO,
  UBICACION_EXTRANJERO,
  UBICACION_MEXICO,
} from './bienes-comunes';
import {
  FechaIso,
  IdCatalogo,
  MENSAJE_NUM_SERIE,
  NUM_SERIE_VEHICULO,
  Opcional,
  RequeridoSi,
} from './validadores';
import { EnteroMonto } from './personas-comunes.dto';

/** tipo_vehiculos.id "otros (especifique)". */
export const VEHICULO_OTRO = 4;

const conPago = (o: VehiculoDto) =>
  !ADQUISICION_SIN_PAGO.includes(Number(o.formaAdquisicionId));

// Vehículos: como el formulario del Declaranet viejo (views/Vehiculos).
export class VehiculoDto {
  @IdCatalogo('El tipo de vehículo es obligatorio')
  tipoVehiculoId!: number;

  @TextoLibre()
  @RequeridoSi(
    (o: VehiculoDto) => Number(o.tipoVehiculoId) === VEHICULO_OTRO,
    'Especifique el tipo de vehículo',
  )
  otroVehiculo?: string | null;

  @IdCatalogo('El titular del vehículo es obligatorio')
  titularId!: number;

  // Tercero (solo con titular «copropiedad con terceros»).
  @IdCatalogo('El tipo de tercero no es válido')
  @RequeridoSi(
    (o: VehiculoDto) => Number(o.titularId) === TITULAR_TERCERO,
    'El tipo de tercero es obligatorio',
  )
  tipoPersonaTerceroId?: number | null;

  @TextoLibre()
  @RequeridoSi(
    (o: VehiculoDto) =>
      Number(o.titularId) === TITULAR_TERCERO &&
      Number(o.tipoPersonaTerceroId) === TIPO_PERSONA_FISICA,
    'El nombre del tercero es obligatorio',
  )
  nombreTerceroF?: string | null;

  @RfcFisica()
  @RequeridoSi(
    (o: VehiculoDto) =>
      Number(o.titularId) === TITULAR_TERCERO &&
      Number(o.tipoPersonaTerceroId) === TIPO_PERSONA_FISICA,
    'El RFC del tercero es obligatorio',
  )
  rfcTerceroF?: string | null;

  @TextoLibre()
  @RequeridoSi(
    (o: VehiculoDto) =>
      Number(o.titularId) === TITULAR_TERCERO &&
      Number(o.tipoPersonaTerceroId) === TIPO_PERSONA_MORAL,
    'La razón social del tercero es obligatoria',
  )
  nombreTerceroM?: string | null;

  @RfcMoral()
  @RequeridoSi(
    (o: VehiculoDto) =>
      Number(o.titularId) === TITULAR_TERCERO &&
      Number(o.tipoPersonaTerceroId) === TIPO_PERSONA_MORAL,
    'El RFC del tercero es obligatorio',
  )
  rfcTerceroM?: string | null;

  // Transmisor de la propiedad.
  @IdCatalogo('El tipo de transmisor es obligatorio')
  tipoTransmisorId!: number;

  @TextoLibre()
  @RequeridoSi(
    (o: VehiculoDto) => Number(o.tipoTransmisorId) === TIPO_PERSONA_FISICA,
    'El nombre del transmisor es obligatorio',
  )
  nombreTransmisorF?: string | null;

  @RfcFisica()
  @Opcional()
  rfcTransmisorF?: string | null;

  @TextoLibre()
  @RequeridoSi(
    (o: VehiculoDto) => Number(o.tipoTransmisorId) === TIPO_PERSONA_MORAL,
    'La razón social del transmisor es obligatoria',
  )
  nombreTransmisorM?: string | null;

  @RfcMoral()
  @RequeridoSi(
    (o: VehiculoDto) => Number(o.tipoTransmisorId) === TIPO_PERSONA_MORAL,
    'El RFC del transmisor es obligatorio',
  )
  rfcTransmisorM?: string | null;

  @IdCatalogo('La relación del transmisor con el titular es obligatoria')
  relacionId!: number;

  @TextoLibre()
  @RequeridoSi(
    (o: VehiculoDto) => Number(o.relacionId) === RELACION_OTRO,
    'Especifique el tipo de relación con el transmisor',
  )
  relacionOtro?: string | null;

  @TextoLibre()
  @IsNotEmpty({ message: 'La marca es obligatoria' })
  marca!: string;

  @TextoLibre()
  @IsNotEmpty({ message: 'El modelo es obligatorio' })
  modelo!: string;

  @AnioVehiculo()
  ano!: number;

  @TextoMayusculas()
  @IsNotEmpty({ message: 'El número de serie o registro es obligatorio' })
  @Matches(NUM_SERIE_VEHICULO, { message: MENSAJE_NUM_SERIE })
  numSerie!: string;

  @IdCatalogo('El lugar de registro es obligatorio')
  lugarRegistroId!: number;

  @IdCatalogo('La entidad federativa no es válida')
  @RequeridoSi(
    (o: VehiculoDto) => Number(o.lugarRegistroId) === UBICACION_MEXICO,
    'La entidad federativa es obligatoria',
  )
  entidadId?: number | null;

  @IdCatalogo('El país no es válido')
  @RequeridoSi(
    (o: VehiculoDto) => Number(o.lugarRegistroId) === UBICACION_EXTRANJERO,
    'El país es obligatorio',
  )
  paisId?: number | null;

  @IdCatalogo('La forma de adquisición es obligatoria')
  formaAdquisicionId!: number;

  @IdCatalogo('La forma de pago no es válida')
  @RequeridoSi(conPago, 'La forma de pago es obligatoria')
  formaPagoId?: number | null;

  @EnteroMonto(
    'El valor de adquisición no es válido (solo enteros, sin centavos)',
  )
  @RequeridoSi(conPago, 'El valor de adquisición es obligatorio')
  valor?: number | null;

  @IdCatalogo('El tipo de moneda no es válido')
  @RequeridoSi(conPago, 'El tipo de moneda es obligatorio')
  monedaId?: number | null;

  @FechaIso('La fecha de adquisición no es válida')
  fecha!: string;

  @TextoLibre(65535)
  @Opcional()
  aclaraciones?: string | null;
}
