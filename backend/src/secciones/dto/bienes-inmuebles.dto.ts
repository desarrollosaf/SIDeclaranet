import { IsNotEmpty, Matches } from 'class-validator';
import {
  ADQUISICION_SIN_PAGO,
  Entero,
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
import { TextoLimpio } from './transformaciones';
import {
  CP_EXTRANJERO,
  FechaIso,
  IdCatalogo,
  MAXIMO_CP_EXTRANJERO,
  MENSAJE_CP_EXTRANJERO,
  Opcional,
  RequeridoSi,
} from './validadores';
import { EnteroMonto } from './personas-comunes.dto';

/** tipo_inmuebles.id "otros (especifique)" y "terreno" (un terreno no tiene construcción). */
export const INMUEBLE_OTRO = 9;
export const INMUEBLE_TERRENO = 8;

const conPago = (o: BienInmuebleDto) =>
  !ADQUISICION_SIN_PAGO.includes(Number(o.formaAdquisicionId));
const esMexico = (o: BienInmuebleDto) =>
  Number(o.ubicacionInmuebleId) === UBICACION_MEXICO;
const esExtranjero = (o: BienInmuebleDto) =>
  Number(o.ubicacionInmuebleId) === UBICACION_EXTRANJERO;
const conConstruccion = (o: BienInmuebleDto) =>
  Number(o.tipoInmuebleId) !== INMUEBLE_TERRENO;

// Bienes inmuebles: como el formulario del Declaranet viejo (bienesinmuebles + domicilio + domicilioExt).
export class BienInmuebleDto {
  @IdCatalogo('El tipo de inmueble es obligatorio')
  tipoInmuebleId!: number;

  @TextoLibre()
  @RequeridoSi(
    (o: BienInmuebleDto) => Number(o.tipoInmuebleId) === INMUEBLE_OTRO,
    'Especifique el tipo de inmueble',
  )
  tipoInmueble?: string | null;

  @IdCatalogo('El titular del inmueble es obligatorio')
  titularId!: number;

  // Tercero (solo con titular «copropiedad con terceros»).
  @IdCatalogo('El tipo de tercero no es válido')
  @RequeridoSi(
    (o: BienInmuebleDto) => Number(o.titularId) === TITULAR_TERCERO,
    'El tipo de tercero es obligatorio',
  )
  tipoTerceroId?: number | null;

  @TextoLibre()
  @RequeridoSi(
    (o: BienInmuebleDto) =>
      Number(o.titularId) === TITULAR_TERCERO &&
      Number(o.tipoTerceroId) === TIPO_PERSONA_FISICA,
    'El nombre del tercero es obligatorio',
  )
  nombreRazonTerceroFisica?: string | null;

  @RfcFisica()
  @Opcional()
  rfcTerceroFisica?: string | null;

  @TextoLibre()
  @RequeridoSi(
    (o: BienInmuebleDto) =>
      Number(o.titularId) === TITULAR_TERCERO &&
      Number(o.tipoTerceroId) === TIPO_PERSONA_MORAL,
    'La razón social del tercero es obligatoria',
  )
  nombreRazonTerceroMoral?: string | null;

  @RfcMoral()
  @RequeridoSi(
    (o: BienInmuebleDto) =>
      Number(o.titularId) === TITULAR_TERCERO &&
      Number(o.tipoTerceroId) === TIPO_PERSONA_MORAL,
    'El RFC del tercero es obligatorio',
  )
  rfcTerceroMoral?: string | null;

  // 0 vale: el inmueble puede ser de la pareja o de un dependiente.
  @Entero(0, 100, 'El porcentaje de propiedad debe estar entre 0 y 100')
  porcentajePropiedad!: number;

  @Entero(
    1,
    999_999_999,
    'La superficie del terreno debe ser un número mayor a 0',
  )
  superficieTerreno!: number;

  @IdCatalogo('La unidad de medida del terreno es obligatoria')
  unidadMedidaTerrenoId!: number;

  @Entero(0, 999_999_999, 'La superficie de construcción no es válida')
  @RequeridoSi(conConstruccion, 'La superficie de construcción es obligatoria')
  superficieConstruccion?: number | null;

  @IdCatalogo('La unidad de medida de la construcción no es válida')
  @RequeridoSi(
    conConstruccion,
    'La unidad de medida de la construcción es obligatoria',
  )
  unidadMedidaConstruccionId?: number | null;

  @IdCatalogo('La forma de adquisición es obligatoria')
  formaAdquisicionId!: number;

  @IdCatalogo('La forma de pago no es válida')
  @RequeridoSi(conPago, 'La forma de pago es obligatoria')
  formaPagoId?: number | null;

  // Transmisor de la propiedad.
  @IdCatalogo('El tipo de transmisor es obligatorio')
  tipoTransmisorId!: number;

  @TextoLibre()
  @RequeridoSi(
    (o: BienInmuebleDto) => Number(o.tipoTransmisorId) === TIPO_PERSONA_FISICA,
    'El nombre del transmisor es obligatorio',
  )
  nombreTransmisorF?: string | null;

  @RfcFisica()
  @Opcional()
  rfcTransmisorF?: string | null;

  @TextoLibre()
  @RequeridoSi(
    (o: BienInmuebleDto) => Number(o.tipoTransmisorId) === TIPO_PERSONA_MORAL,
    'El nombre del transmisor es obligatorio',
  )
  nombreTransmisorM?: string | null;

  @RfcMoral()
  @RequeridoSi(
    (o: BienInmuebleDto) => Number(o.tipoTransmisorId) === TIPO_PERSONA_MORAL,
    'El RFC del transmisor es obligatorio',
  )
  rfcTransmisorM?: string | null;

  @IdCatalogo('La relación del transmisor con el titular es obligatoria')
  relacionTransmisorId!: number;

  @TextoLibre()
  @RequeridoSi(
    (o: BienInmuebleDto) => Number(o.relacionTransmisorId) === RELACION_OTRO,
    'Especifique la relación del transmisor',
  )
  relacionTransmisor?: string | null;

  @EnteroMonto(
    'El valor de adquisición no es válido (solo enteros, sin centavos)',
  )
  @RequeridoSi(conPago, 'El valor de adquisición es obligatorio')
  valorAdquisicion?: number | null;

  @IdCatalogo('El valor es conforme a: es obligatorio')
  valorConformeId!: number;

  @IdCatalogo('El tipo de moneda no es válido')
  @RequeridoSi(conPago, 'El tipo de moneda es obligatorio')
  tipoMonedaId?: number | null;

  @FechaIso('La fecha de adquisición no es válida')
  fechaAdquisicion!: string;

  @TextoLibre()
  @IsNotEmpty({ message: 'Los datos del registro público son obligatorios' })
  datosRegistro!: string;

  @IdCatalogo('La ubicación del inmueble es obligatoria')
  ubicacionInmuebleId!: number;

  // Domicilio en México.
  @TextoLibre()
  @RequeridoSi(esMexico, 'La calle es obligatoria')
  calle?: string | null;

  @TextoLibre()
  @RequeridoSi(esMexico, 'El número exterior es obligatorio')
  numExt?: string | null;

  @TextoLibre()
  @Opcional()
  numInt?: string | null;

  @IdCatalogo('La entidad federativa no es válida')
  @RequeridoSi(esMexico, 'La entidad federativa es obligatoria')
  entidadId?: number | null;

  @IdCatalogo('El municipio o alcaldía no es válido')
  @RequeridoSi(esMexico, 'El municipio o alcaldía es obligatorio')
  municipioId?: number | null;

  @TextoLibre()
  @RequeridoSi(esMexico, 'La colonia o localidad es obligatoria')
  colonia?: string | null;

  @TextoLimpio()
  @Matches(/^\d{5}$/, { message: 'El código postal debe tener 5 dígitos' })
  @RequeridoSi(esMexico, 'El código postal es obligatorio')
  codigoPostal?: string | null;

  // Domicilio en el extranjero.
  @TextoLibre()
  @RequeridoSi(esExtranjero, 'La calle es obligatoria')
  calleExt?: string | null;

  @TextoLibre()
  @RequeridoSi(esExtranjero, 'El número exterior es obligatorio')
  numExtExt?: string | null;

  @TextoLibre()
  @Opcional()
  numIntExt?: string | null;

  @TextoLibre()
  @RequeridoSi(esExtranjero, 'El país es obligatorio')
  paisExt?: string | null;

  @TextoLibre()
  @RequeridoSi(esExtranjero, 'El estado o provincia es obligatorio')
  entidadExt?: string | null;

  @TextoLibre()
  @RequeridoSi(esExtranjero, 'La colonia o localidad es obligatoria')
  coloniaExt?: string | null;

  @TextoLibre(MAXIMO_CP_EXTRANJERO)
  @Matches(CP_EXTRANJERO, { message: MENSAJE_CP_EXTRANJERO })
  @RequeridoSi(esExtranjero, 'El código postal es obligatorio')
  codigoPostalExt?: string | null;

  @TextoLibre(65535)
  @Opcional()
  observaciones?: string | null;
}
