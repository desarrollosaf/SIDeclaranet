import { IsIn, IsString, MaxLength } from 'class-validator';
import { INSTRUMENTO_OTRO } from '../constantes-patrimonial';
import { TextoMayusculas } from './transformaciones';
import { FechaHasta, UnoOCero, anioActual } from './validadores-patrimonial';
import { IdCatalogo, MonedaEntera, Opcional, RequeridoSi } from './validadores';

// Un monto vacío o en 0 cuenta como que no hubo ese ingreso.
const hay = (v: unknown) => typeof v === 'number' && v > 0;
const fue = (o: FueServidorPublicoDto) => Number(o.fueServidorPublico) === 1;
// Con "No" no se captura nada más; con "Sí" cada monto pide su dato de apoyo.
const conMonto =
  (monto: keyof FueServidorPublicoDto) => (o: FueServidorPublicoDto) =>
    fue(o) && hay(o[monto]);

// ¿Te desempeñaste como servidor público el año inmediato anterior? Si sí: periodo y montos.
// Los totales (otros ingresos, neto y neto + pareja) no se reciben: los calcula el servidor.
export class FueServidorPublicoDto {
  @UnoOCero()
  @IsIn([0, 1], { message: 'Indique si se desempeñó como servidor público' })
  fueServidorPublico!: number;

  // Debe ser del año inmediato anterior o antes.
  @RequeridoSi(fue, 'La fecha de inicio es obligatoria')
  @FechaHasta(
    'La fecha de inicio no es válida o es posterior al año inmediato anterior',
    () => `${anioActual() - 1}-12-31`,
  )
  fechaInicio?: string | null;

  @RequeridoSi(fue, 'La fecha de conclusión es obligatoria')
  @FechaHasta('La fecha de conclusión no es válida o es futura')
  fechaConclusion?: string | null;

  // I. Remuneración neta.
  @RequeridoSi(fue, 'La remuneración neta es obligatoria')
  @MonedaEntera('La remuneración neta no es válida')
  remuneracionNeta?: number | null;

  // II.1 Actividad industrial, comercial y/o empresarial.
  @Opcional()
  @MonedaEntera()
  ingresoPorActividadIce?: number | null;

  @TextoMayusculas()
  @RequeridoSi(
    conMonto('ingresoPorActividadIce'),
    'El nombre o razón social es obligatorio',
  )
  @IsString()
  @MaxLength(255)
  nombreRazonSocial?: string | null;

  @TextoMayusculas()
  @RequeridoSi(
    conMonto('ingresoPorActividadIce'),
    'El tipo de negocio es obligatorio',
  )
  @IsString()
  @MaxLength(255)
  tipoDeNegocio?: string | null;

  // II.2 Actividad financiera.
  @Opcional()
  @MonedaEntera()
  ingresoPorActividadFinanciera?: number | null;

  @RequeridoSi(
    conMonto('ingresoPorActividadFinanciera'),
    'El tipo de instrumento es obligatorio',
  )
  @IdCatalogo('El tipo de instrumento no es válido')
  tipoDeInstrumentoId?: number | null;

  @TextoMayusculas()
  @RequeridoSi(
    (o: FueServidorPublicoDto) =>
      conMonto('ingresoPorActividadFinanciera')(o) &&
      Number(o.tipoDeInstrumentoId) === INSTRUMENTO_OTRO,
    'Especifique el instrumento',
  )
  @IsString()
  @MaxLength(255)
  especifiqueInstrumento?: string | null;

  // II.3 Servicios profesionales, consejos, consultorías y/o asesorías.
  @Opcional()
  @MonedaEntera()
  ingresoPorServiciosProfesionales?: number | null;

  @TextoMayusculas()
  @RequeridoSi(
    conMonto('ingresoPorServiciosProfesionales'),
    'El tipo de servicio prestado es obligatorio',
  )
  @IsString()
  @MaxLength(255)
  tipoDeServicio?: string | null;

  // II.4 Enajenación de bienes.
  @Opcional()
  @MonedaEntera()
  ingresoPorEnajenacionBienes?: number | null;

  @RequeridoSi(
    conMonto('ingresoPorEnajenacionBienes'),
    'El tipo de bien enajenado es obligatorio',
  )
  @IdCatalogo('El tipo de bien enajenado no es válido')
  tipoDeBienId?: number | null;

  // II.5 Otros ingresos.
  @Opcional()
  @MonedaEntera()
  ingresoOtrosNoConsiderados?: number | null;

  @TextoMayusculas()
  @RequeridoSi(
    conMonto('ingresoOtrosNoConsiderados'),
    'El tipo de ingreso es obligatorio',
  )
  @IsString()
  @MaxLength(255)
  tipoDeIngresoNoConsiderado?: string | null;

  // B. Ingreso neto de la pareja y/o dependientes económicos.
  @Opcional()
  @MonedaEntera()
  ingresoNetoPareja?: number | null;

  @Opcional()
  @TextoMayusculas()
  @IsString()
  @MaxLength(1000)
  observaciones?: string | null;
}
