import { IsString, MaxLength } from 'class-validator';
import { INSTRUMENTO_OTRO } from '../constantes-patrimonial';
import { TextoMayusculas } from './transformaciones';
import { IdCatalogo, Moneda, Opcional, RequeridoSi } from './validadores';

// Un monto vacío o en 0 cuenta como que no hubo ese ingreso.
const hay = (v: unknown) => typeof v === 'number' && v > 0;

// Ingresos netos del declarante, pareja y/o dependientes económicos. Los totales (suma, neto y
// neto + pareja) no se reciben: el servidor los calcula.
export class IngresosDto {
  // I. Remuneración neta por el cargo público.
  @Moneda('La remuneración neta es obligatoria')
  ingresoMensualPublico!: number;

  // II.1 Actividad industrial, comercial y/o empresarial.
  @Opcional()
  @Moneda()
  ingresoPorActividadIce?: number | null;

  @TextoMayusculas()
  @RequeridoSi(
    (o: IngresosDto) => hay(o.ingresoPorActividadIce),
    'El nombre o razón social es obligatorio',
  )
  @IsString()
  @MaxLength(255)
  nombreRazonSocial?: string | null;

  @TextoMayusculas()
  @RequeridoSi(
    (o: IngresosDto) => hay(o.ingresoPorActividadIce),
    'El tipo de negocio es obligatorio',
  )
  @IsString()
  @MaxLength(255)
  tipoDeNegocio?: string | null;

  // II.2 Actividad financiera.
  @Opcional()
  @Moneda()
  ingresoPorActividadFinanciera?: number | null;

  @RequeridoSi(
    (o: IngresosDto) => hay(o.ingresoPorActividadFinanciera),
    'El tipo de instrumento es obligatorio',
  )
  @IdCatalogo('El tipo de instrumento no es válido')
  tipoDeInstrumento?: number | null;

  @TextoMayusculas()
  @RequeridoSi(
    (o: IngresosDto) =>
      hay(o.ingresoPorActividadFinanciera) &&
      Number(o.tipoDeInstrumento) === INSTRUMENTO_OTRO,
    'Especifique el instrumento',
  )
  @IsString()
  @MaxLength(255)
  especifiqueInstrumento?: string | null;

  // II.3 Servicios profesionales, consejos, consultorías y/o asesorías.
  @Opcional()
  @Moneda()
  ingresoPorServiciosProfesionales?: number | null;

  @TextoMayusculas()
  @RequeridoSi(
    (o: IngresosDto) => hay(o.ingresoPorServiciosProfesionales),
    'El tipo de servicio prestado es obligatorio',
  )
  @IsString()
  @MaxLength(255)
  tipoDeServicio?: string | null;

  // II.4 Enajenación de bienes (no aplica en la declaración inicial; lo revisa el manejador).
  @Opcional()
  @Moneda()
  ingresoEnajenacion?: number | null;

  @Opcional()
  @IdCatalogo('El tipo de bien enajenado no es válido')
  tipoBienEnajenadoId?: number | null;

  // II.5 Otros ingresos.
  @Opcional()
  @Moneda()
  ingresoOtros?: number | null;

  @TextoMayusculas()
  @RequeridoSi(
    (o: IngresosDto) => hay(o.ingresoOtros),
    'El tipo de ingreso es obligatorio',
  )
  @IsString()
  @MaxLength(255)
  tipoDeIngreso?: string | null;

  // B. Ingreso neto de la pareja y/o dependientes económicos.
  @Opcional()
  @Moneda()
  ingresoMensualNetoPareja?: number | null;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(1000)
  aclaracionesObservaciones?: string | null;
}
