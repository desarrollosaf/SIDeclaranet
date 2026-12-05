import { IsNotEmpty, Matches } from 'class-validator';
import {
  RfcFisica,
  RfcMoral,
  TextoLibre,
  TIPO_PERSONA_FISICA,
  TIPO_PERSONA_MORAL,
  TITULARES_INVERSION_TERCERO,
  UBICACION_EXTRANJERO,
  UBICACION_MEXICO,
} from './bienes-comunes';
import { IdCatalogo, Moneda, Opcional, RequeridoSi } from './validadores';

const conTercero = (o: InversionDto) =>
  TITULARES_INVERSION_TERCERO.includes(Number(o.titularInversionId));

// Inversiones, cuentas bancarias y otros valores: como el formulario del Declaranet viejo
// (views/inversionesDeclarante).
export class InversionDto {
  @IdCatalogo('El tipo de inversión es obligatorio')
  tipoInversionId!: number;

  @IdCatalogo('El fondo de inversión es obligatorio')
  descripcionTipoInversionId!: number;

  @IdCatalogo('El titular de la inversión es obligatorio')
  titularInversionId!: number;

  // Tercero (solo con titulares «en copropiedad con terceros»).
  @IdCatalogo('El tipo de tercero no es válido')
  @RequeridoSi(conTercero, 'El tipo de tercero es obligatorio')
  tipoTerceroId?: number | null;

  @TextoLibre()
  @RequeridoSi(
    (o: InversionDto) => Number(o.tipoTerceroId) === TIPO_PERSONA_FISICA,
    'El nombre del tercero es obligatorio',
  )
  nombreTerceroFisica?: string | null;

  @RfcFisica()
  @RequeridoSi(
    (o: InversionDto) => Number(o.tipoTerceroId) === TIPO_PERSONA_FISICA,
    'El RFC del tercero es obligatorio',
  )
  rfcTerceroFisica?: string | null;

  @TextoLibre()
  @RequeridoSi(
    (o: InversionDto) => Number(o.tipoTerceroId) === TIPO_PERSONA_MORAL,
    'La razón social del tercero es obligatoria',
  )
  nombreTerceroMoral?: string | null;

  @RfcMoral()
  @RequeridoSi(
    (o: InversionDto) => Number(o.tipoTerceroId) === TIPO_PERSONA_MORAL,
    'El RFC del tercero es obligatorio',
  )
  rfcTerceroMoral?: string | null;

  @IdCatalogo('El lugar donde se localiza la inversión es obligatorio')
  ubicacionInversionId!: number;

  @TextoLibre()
  @IsNotEmpty({ message: 'La institución o razón social es obligatoria' })
  institucionRazonSocial!: string;

  // RFC de la institución: solo cuando se localiza en México.
  @TextoLibre(15)
  @Matches(/^[A-ZÑ&]{3}\d{6}[A-Z\d]{0,3}$/, {
    message: 'El RFC de la institución no es válido',
  })
  @RequeridoSi(
    (o: InversionDto) => Number(o.ubicacionInversionId) === UBICACION_MEXICO,
    'El RFC de la institución es obligatorio',
  )
  rfcTitular?: string | null;

  @IdCatalogo('El país donde se localiza no es válido')
  @RequeridoSi(
    (o: InversionDto) =>
      Number(o.ubicacionInversionId) === UBICACION_EXTRANJERO,
    'El país donde se localiza es obligatorio',
  )
  paisUbicacionCuentaId?: number | null;

  @TextoLibre(16)
  @Matches(/^[0-9A-ZÁÉÍÓÚÜÑ\- ]+$/, {
    message: 'El número de cuenta, contrato o póliza no es válido',
  })
  @IsNotEmpty({
    message: 'El número de cuenta, contrato o póliza es obligatorio',
  })
  numeroCuentaPoliza!: string;

  @IdCatalogo('El tipo de moneda es obligatorio')
  tipoMonedaId!: number;

  @Moneda('El saldo no es válido')
  saldoALaFecha!: number;

  @TextoLibre(65535)
  @Opcional()
  aclaracionesObservaciones?: string | null;
}
