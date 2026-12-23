import {
  ADQUISICION_SIN_PAGO,
  RELACION_OTRO,
  RfcFisica,
  RfcMoral,
  TextoLibre,
  TIPO_PERSONA_FISICA,
  TIPO_PERSONA_MORAL,
  TITULAR_TERCERO,
} from './bienes-comunes';
import { FechaIso, IdCatalogo, Opcional, RequeridoSi } from './validadores';
import { EnteroMonto } from './personas-comunes.dto';

/** tipo_bien_bienes_muebles.id "otros (especifique)": pide «Especifique» y no la descripción. */
export const MUEBLE_OTRO = 6;

const conPago = (o: BienMuebleDto) =>
  !ADQUISICION_SIN_PAGO.includes(Number(o.formaAdquisicionId));

// Bienes muebles: como el formulario del Declaranet viejo (views/BienesMuebles).
export class BienMuebleDto {
  @IdCatalogo('El titular del bien es obligatorio')
  titularBienId!: number;

  @IdCatalogo('El tipo de bien es obligatorio')
  tipoBienId!: number;

  @TextoLibre()
  @RequeridoSi(
    (o: BienMuebleDto) => Number(o.tipoBienId) === MUEBLE_OTRO,
    'Especifique el tipo de bien',
  )
  especifique?: string | null;

  // Tercero (solo con titular «copropiedad con terceros»).
  @IdCatalogo('El tipo de tercero no es válido')
  @RequeridoSi(
    (o: BienMuebleDto) => Number(o.titularBienId) === TITULAR_TERCERO,
    'El tipo de tercero es obligatorio',
  )
  tipoTerceroId?: number | null;

  @TextoLibre()
  @RequeridoSi(
    (o: BienMuebleDto) =>
      Number(o.titularBienId) === TITULAR_TERCERO &&
      Number(o.tipoTerceroId) === TIPO_PERSONA_FISICA,
    'El nombre del tercero es obligatorio',
  )
  nombreTercero?: string | null;

  @TextoLibre()
  @RequeridoSi(
    (o: BienMuebleDto) =>
      Number(o.titularBienId) === TITULAR_TERCERO &&
      Number(o.tipoTerceroId) === TIPO_PERSONA_MORAL,
    'La denominación o razón social del tercero es obligatoria',
  )
  denominacionRazon?: string | null;

  @RfcFisica()
  @RequeridoSi(
    (o: BienMuebleDto) =>
      Number(o.titularBienId) === TITULAR_TERCERO &&
      Number(o.tipoTerceroId) === TIPO_PERSONA_FISICA,
    'El RFC del tercero es obligatorio',
  )
  rfcTerceroFisica?: string | null;

  @RfcMoral()
  @RequeridoSi(
    (o: BienMuebleDto) =>
      Number(o.titularBienId) === TITULAR_TERCERO &&
      Number(o.tipoTerceroId) === TIPO_PERSONA_MORAL,
    'El RFC del tercero es obligatorio',
  )
  rfcTerceroMoral?: string | null;

  // Transmisor de la propiedad (1 persona física, 2 persona moral).
  @IdCatalogo('El transmisor de la propiedad es obligatorio')
  transmisorPropiedadId!: number;

  @TextoLibre()
  @RequeridoSi(
    (o: BienMuebleDto) =>
      Number(o.transmisorPropiedadId) !== TIPO_PERSONA_MORAL,
    'El nombre del transmisor es obligatorio',
  )
  nombreTransmisor?: string | null;

  @TextoLibre()
  @RequeridoSi(
    (o: BienMuebleDto) =>
      Number(o.transmisorPropiedadId) === TIPO_PERSONA_MORAL,
    'La denominación o razón social del transmisor es obligatoria',
  )
  denominacionRsTransmisor?: string | null;

  // El RFC de la persona física es opcional (10 o 13); el de la moral es obligatorio (12).
  @RfcFisica()
  @Opcional()
  rfcTransmisorF?: string | null;

  @RfcMoral()
  @RequeridoSi(
    (o: BienMuebleDto) =>
      Number(o.transmisorPropiedadId) === TIPO_PERSONA_MORAL,
    'El RFC del transmisor es obligatorio',
  )
  rfcTransmisorM?: string | null;

  @IdCatalogo('La relación del transmisor con el titular es obligatoria')
  relacionTransmisorId!: number;

  @TextoLibre()
  @RequeridoSi(
    (o: BienMuebleDto) => Number(o.relacionTransmisorId) === RELACION_OTRO,
    'Especifique la relación del transmisor',
  )
  especifiqueRelacionTransmisor?: string | null;

  @TextoLibre(65535)
  @RequeridoSi(
    (o: BienMuebleDto) => Number(o.tipoBienId) !== MUEBLE_OTRO,
    'La descripción del bien es obligatoria',
  )
  descripcionBien?: string | null;

  @IdCatalogo('La forma de adquisición es obligatoria')
  formaAdquisicionId!: number;

  @IdCatalogo('La forma de pago no es válida')
  @RequeridoSi(conPago, 'La forma de pago es obligatoria')
  formaPagoId?: number | null;

  @EnteroMonto(
    'El valor de adquisición no es válido (solo enteros, sin centavos)',
  )
  @RequeridoSi(conPago, 'El valor de adquisición es obligatorio')
  valorAdquisicion?: number | null;

  @IdCatalogo('El tipo de moneda no es válido')
  @RequeridoSi(conPago, 'El tipo de moneda es obligatorio')
  tipoMonedaId?: number | null;

  @FechaIso('La fecha de adquisición no es válida')
  fechaAdquisicion!: string;

  @TextoLibre(65535)
  @Opcional()
  aclaraciones?: string | null;
}
