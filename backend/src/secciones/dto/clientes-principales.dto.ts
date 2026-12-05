import { IsString, Matches, MaxLength } from 'class-validator';
import { TextoMayusculas } from './transformaciones';
import { IdCatalogo, Opcional, RequeridoSi } from './validadores';
import {
  Entero,
  MAXIMO_OBSERVACIONES,
  MAXIMO_TEXTO,
  RFC_CUALQUIERA,
  RFC_FISICA,
  RFC_MORAL,
  SECTOR_OTRO,
  SI,
} from './intereses-a.dto';

// regimen_fiscal.id 1 = persona física; lugar_donde_resides.id 1 = México, 2 = extranjero.
export const CLIENTE_FISICA = 1;
export const CLIENTE_MORAL = 2;
export const RESIDE_MEXICO = 1;
export const RESIDE_EXTRANJERO = 2;

const hayActividad = (o: ClientePrincipalDto) => o.respuestasId === SI;
const fisica = (o: ClientePrincipalDto) =>
  hayActividad(o) && o.regimenFiscalId === CLIENTE_FISICA;
const moral = (o: ClientePrincipalDto) =>
  hayActividad(o) && o.regimenFiscalId === CLIENTE_MORAL;

// Clientes principales: como Clientes/form.blade.php. Solo si «realiza actividad lucrativa» es
// sí se piden (y se guardan) los demás datos.
export class ClientePrincipalDto {
  @IdCatalogo('Indique si realiza alguna actividad lucrativa')
  respuestasId!: number;

  @RequeridoSi(
    hayActividad,
    'El titular de la actividad lucrativa es obligatorio',
  )
  @IdCatalogo('El titular de la actividad lucrativa no es válido')
  tipoRelacionesId?: number | null;

  @RequeridoSi(
    hayActividad,
    'El nombre de la empresa o servicio que proporciona es obligatorio',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombreEmpresa?: string | null;

  @RequeridoSi(hayActividad, 'El RFC es obligatorio')
  @TextoMayusculas()
  @Matches(RFC_CUALQUIERA, {
    message: 'Ingresa un RFC válido de persona física o moral',
  })
  rfc?: string | null;

  @RequeridoSi(hayActividad, 'El tipo de cliente principal es obligatorio')
  @IdCatalogo('El tipo de cliente principal no es válido')
  regimenFiscalId?: number | null;

  @RequeridoSi(fisica, 'El nombre del cliente principal es obligatorio')
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombreCliente?: string | null;

  @RequeridoSi(fisica, 'El RFC del cliente es obligatorio')
  @TextoMayusculas()
  @Matches(RFC_FISICA, { message: 'El formato de RFC es de 10 a 13 dígitos' })
  rfcCliente?: string | null;

  @RequeridoSi(moral, 'La razón social del cliente principal es obligatoria')
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  nombreClienteMoral?: string | null;

  @RequeridoSi(moral, 'El RFC del cliente es obligatorio')
  @TextoMayusculas()
  @Matches(RFC_MORAL, { message: 'Ingresa RFC a 12 dígitos' })
  rfcClienteMoral?: string | null;

  @RequeridoSi(hayActividad, 'El sector productivo es obligatorio')
  @IdCatalogo('El sector productivo no es válido')
  sectoresId?: number | null;

  @RequeridoSi(
    (o: ClientePrincipalDto) => hayActividad(o) && o.sectoresId === SECTOR_OTRO,
    'Especifique el sector productivo',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  sectorEspecifique?: string | null;

  @RequeridoSi(
    hayActividad,
    'El monto aproximado del beneficio o ganancia mensual es obligatorio',
  )
  @Entero('El monto aproximado no es válido', 0, 99_999_999)
  montoBeneficio?: number | null;

  @RequeridoSi(hayActividad, 'El lugar donde se ubica es obligatorio')
  @IdCatalogo('El lugar donde se ubica no es válido')
  lugarDondeResidesId?: number | null;

  @RequeridoSi(
    (o: ClientePrincipalDto) =>
      hayActividad(o) && o.lugarDondeResidesId === RESIDE_MEXICO,
    'La entidad federativa es obligatoria',
  )
  @IdCatalogo('La entidad federativa no es válida')
  entidadesId?: number | null;

  @RequeridoSi(
    (o: ClientePrincipalDto) =>
      hayActividad(o) && o.lugarDondeResidesId === RESIDE_EXTRANJERO,
    'El país donde se localiza es obligatorio',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  pais?: string | null;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_OBSERVACIONES)
  aclaraciones?: string | null;
}
