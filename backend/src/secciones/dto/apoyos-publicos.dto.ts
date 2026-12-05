import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { TextoMayusculas } from './transformaciones';
import { IdCatalogo, Opcional, RequeridoSi } from './validadores';
import { Entero, MAXIMO_OBSERVACIONES, MAXIMO_TEXTO } from './intereses-a.dto';

// Ids de «otro» y «monetario» en los catálogos del formulario viejo.
export const TITULAR_APOYO_OTRO = 23;
export const TIPO_APOYO_OTRO = 4;
export const FORMA_RECEPCION_MONETARIO = 1;

// Apoyos o beneficios públicos: como apoyoBeneficiosDeclarante/form.blade.php.
export class ApoyoPublicoDto {
  @IdCatalogo('El titular del apoyo o beneficio es obligatorio')
  titularApoyoId!: number;

  @RequeridoSi(
    (o: ApoyoPublicoDto) => o.titularApoyoId === TITULAR_APOYO_OTRO,
    'Especifique el titular del apoyo o beneficio',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especifiqueTitular?: string | null;

  @TextoMayusculas()
  @IsString({ message: 'El nombre del programa es obligatorio' })
  @IsNotEmpty({ message: 'El nombre del programa es obligatorio' })
  @MaxLength(MAXIMO_TEXTO)
  nombrePrograma!: string;

  @TextoMayusculas()
  @IsString({ message: 'La institución que otorga el apoyo es obligatoria' })
  @IsNotEmpty({ message: 'La institución que otorga el apoyo es obligatoria' })
  @MaxLength(MAXIMO_TEXTO)
  nombreInstitucion!: string;

  @IdCatalogo('El nivel u orden de gobierno es obligatorio')
  nivelOrdenGobiernoId!: number;

  @IdCatalogo('El tipo de apoyo es obligatorio')
  tipoApoyoId!: number;

  @RequeridoSi(
    (o: ApoyoPublicoDto) => o.tipoApoyoId === TIPO_APOYO_OTRO,
    'Especifique el tipo de apoyo',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especifiqueApoyo?: string | null;

  @IdCatalogo('La forma de recepción del beneficio es obligatoria')
  formaRecepcionId!: number;

  @RequeridoSi(
    (o: ApoyoPublicoDto) => o.formaRecepcionId === FORMA_RECEPCION_MONETARIO,
    'El tipo de moneda es obligatorio',
  )
  @IdCatalogo('El tipo de moneda no es válido')
  tipoDeMonedaId?: number | null;

  @RequeridoSi(
    (o: ApoyoPublicoDto) =>
      o.formaRecepcionId != null &&
      o.formaRecepcionId !== FORMA_RECEPCION_MONETARIO,
    'Especifique la especie',
  )
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_TEXTO)
  especifiqueEspecie?: string | null;

  @Entero('El monto mensual aproximado del beneficio no es válido')
  montoMensual!: number;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(MAXIMO_OBSERVACIONES)
  aclaracionesObservaciones?: string | null;
}
