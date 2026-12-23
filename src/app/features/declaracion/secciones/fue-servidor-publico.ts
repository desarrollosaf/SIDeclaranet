import { CampoSeccion, ConfigSeccion } from './tipos';

const num = (v: Record<string, unknown>, c: string): number => Number(v[c] ?? 0);
const SI: { campo: string; valores: number[] } = { campo: 'fueServidorPublico', valores: [1] };
const DESPUES_DE_IMPUESTOS = '(Después de impuestos).';

/** Montos en pesos enteros (la columna es INTEGER), en el renglón de su encabezado. */
function monto(nombre: string, etiqueta: string, extra: Partial<CampoSeccion> = {}): CampoSeccion {
  return {
    nombre,
    etiqueta,
    tipo: 'moneda',
    enteros: true,
    etiquetaOculta: true,
    ...extra,
  };
}

function suma(
  nombre: string,
  etiqueta: string,
  formula: CampoSeccion['formula'],
  extra: Partial<CampoSeccion> = {},
): CampoSeccion {
  return { nombre, etiqueta, tipo: 'calculado', enteros: true, formula, ...extra };
}

function titulo(nombre: string, etiqueta: string, extra: Partial<CampoSeccion> = {}): CampoSeccion {
  return { nombre, etiqueta, tipo: 'seccionTitulo', ...extra };
}

export const FUE_SERVIDOR_PUBLICO: ConfigSeccion = {
  clave: 'fue-servidor-publico',
  // Instrucciones y aviso solo con «Sí».
  textosSi: SI,
  titulo: '¿Te desempeñaste como servidor público en el año inmediato anterior?',
  instrucciones:
    'Capturar cantidades libres de impuestos, sin comas, puntos, centavos y ceros a la izquierda.',
  ayuda: [
    'Fecha de inicio. Señalar la fecha en que ingresó al cargo.',
    'Fecha de conclusión. Señalar la fecha en que concluyó el encargo.',
    'Remuneración neta del declarante, recibida durante el tiempo en el que se desempeñó como servidor público en el año inmediato anterior. (Por conceptos de sueldos, aguinaldos, honorarios, compensaciones, bonos, aguinaldos y otras prestaciones). (Cantidades netas después de impuestos). Declarar el monto neto que obtuvo durante el tiempo que se desempeñó como servidor público el año inmediato anterior. Este monto deberá incluir sueldo, honorarios, compensaciones, bonos, aguinaldos y otras prestaciones.',
    'Otros ingresos del declarante recibidos durante el año inmediato anterior. Este rubro se llena automáticamente.',
    [
      'Por actividad industrial, comercial y / o empresarial (después de impuestos). Señalar el monto neto recibido durante el año inmediato anterior, por alguna o algunas de las actividades descritas.',
      [
        'Nombre o razón social. Proporcionar el nombre, razón social o denominación del negocio, en el cual se lleva a cabo la actividad o alguna de las actividades antes mencionadas por la cual se generó el ingreso.',
        'Tipo de negocio. Señalar el tipo de negocio por el cual obtuvo el ingreso.',
      ],
      'Por actividad financiera (rendimientos o ganancias). (Después de impuestos). Señalar el monto neto recibido durante el año inmediato anterior, de los rendimientos o ganancias que en su caso se hayan generado por su actividad financiera.',
      [
        'Tipo de instrumento que generó el rendimiento o ganancia. Seleccionar el instrumento que generó el rendimiento o ganancia de las siguientes opciones: capital, fondos de inversión, organizaciones privadas, seguro de separación individualizado, valores bursátiles, bonos y / u otros (especifique).',
      ],
      'Por servicios profesionales, consejos, consultorías y / o asesorías (después de impuestos). Señalar el monto neto recibido durante el año inmediato anterior, que obtuvo derivado de servicios profesionales distintos al empleo, cargo o comisión que desempeñe, por su participación en consejos o consultorías, y / o por asesorías que le generen alguna remuneración económica.',
      [
        'Tipo de servicio prestado. Indicar el tipo de servicio que prestó, el tipo de participación en los consejos o consultorías, así como el tipo de asesorías que llevo a cabo.',
      ],
      'Por enajenación de bienes (después de impuestos). Proporcionar el monto neto recibido durante el año inmediato anterior, por la venta de algún bien inmueble, vehículo y / o mueble.',
      ['Tipo de bien enajenado. Señalar el tipo de bien vendido inmueble, vehículo o mueble.'],
      'Otros ingresos no considerados a los anteriores (después de impuestos). Señalar el monto neto recibido durante el año inmediato anterior, por algún otro ingreso que no esté considerado en los numerales que anteceden.',
      [
        'Especificar tipo de ingreso. Indicar si el ingreso derivó de arrendamiento, regalía, sorteo, concurso, donación, seguro de vida o alguno distinto no considerado en los rubros anteriores.',
      ],
    ],
    'Ingreso neto del declarante recibido durante el año inmediato anterior. Este rubro se llenará automáticamente.',
    'Ingreso neto de la pareja y / o dependientes económicos recibidos durante el año inmediato anterior (después de impuestos). Proporcionar el monto o los montos recibidos por la pareja y / o dependientes económicos, durante el año inmediato anterior.',
    'Total de ingresos netos percibidos por el declarante, pareja y / o dependientes económicos el año inmediato anterior. Este rubro se llenará automáticamente.',
    'Aclaraciones / Observaciones. En este espacio el declarante podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
  montosEnColumna: true,
  campos: [
    {
      nombre: 'fueServidorPublico',
      etiqueta: '¿Te desempeñaste como servidor público en el año inmediato anterior? *',
      tipo: 'radio',
      requerido: true,
      opciones: [
        { id: 1, nombre: 'SÍ' },
        { id: 0, nombre: 'NO' },
      ],
      ancho: 'completo',
      // Como en el sistema anterior: «No» marcado de inicio y cambia sin preguntar.
      valorInicial: 0,
      sinConfirmar: true,
    },
  ],
  grupos: [
    {
      titulo: 'Periodo como servidor público',
      visibleSi: SI,
      campos: [
        {
          nombre: 'fechaInicio',
          etiqueta: 'Fecha de inicio *',
          tipo: 'fecha',
          requerido: true,
          // Como en el sistema anterior: a más tardar el 31 de diciembre del año anterior.
          fechaMaxima: () => `${new Date().getFullYear() - 1}-12-31`,
        },
        {
          nombre: 'fechaConclusion',
          etiqueta: 'Fecha de conclusión *',
          tipo: 'fecha',
          requerido: true,
          // No antes del inicio ni futura.
          fechaMinima: (v) => (typeof v['fechaInicio'] === 'string' ? v['fechaInicio'] : null),
        },
      ],
    },
    {
      titulo: 'Ingresos del declarante',
      visibleSi: SI,
      campos: [
        titulo(
          'tituloI',
          'I. REMUNERACIÓN NETA DEL DECLARANTE, RECIBIDA DURANTE EL TIEMPO EN EL QUE SE DESEMPEÑÓ COMO SERVIDOR PÚBLICO EN EL AÑO INMEDIATO ANTERIOR (POR CONCEPTO DE SUELDOS, HONORARIOS, COMPENSACIONES, BONOS, AGUINALDOS Y OTRAS PRESTACIONES)',
          { destacado: true, nota: '(Cantidades netas después de impuestos).' },
        ),
        monto('remuneracionNeta', 'I. Remuneración neta del declarante: *', { requerido: true }),
        titulo(
          'tituloII',
          'II. OTROS INGRESOS DEL DECLARANTE RECIBIDOS DURANTE EL TIEMPO EN EL QUE SE DESEMPEÑÓ COMO SERVIDOR PÚBLICO EN EL AÑO INMEDIATO ANTERIOR (SUMA DEL II.1 AL II.5)',
          { destacado: true },
        ),
        titulo('titulo21', 'II.1. Por actividad industrial, comercial y / o empresarial:', {
          nota: DESPUES_DE_IMPUESTOS,
        }),
        monto(
          'ingresoPorActividadIce',
          'II.1 Por actividad industrial, comercial y / o empresarial',
        ),
        {
          nombre: 'nombreRazonSocial',
          etiqueta: 'Nombre o razón social *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'p. ej. Desarrollo S.A de C.V.',
          visibleSi: { campo: 'ingresoPorActividadIce', positivo: true },
        },
        {
          nombre: 'tipoDeNegocio',
          etiqueta: 'Tipo de negocio: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'p. ej. Desarrollo y comercialización de sistemas.',
          visibleSi: { campo: 'ingresoPorActividadIce', positivo: true },
        },
        titulo('titulo22', 'II.2 Por actividad financiera (rendimientos o ganancias):', {
          nota: DESPUES_DE_IMPUESTOS,
        }),
        monto('ingresoPorActividadFinanciera', 'II.2 Por actividad financiera'),
        {
          nombre: 'tipoDeInstrumentoId',
          etiqueta: 'Tipo de instrumento que generó el rendimiento o ganancia: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'tiposInstrumento',
          visibleSi: { campo: 'ingresoPorActividadFinanciera', positivo: true },
        },
        {
          nombre: 'especifiqueInstrumento',
          etiqueta: 'Especifique: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          visibleSi: [
            { campo: 'ingresoPorActividadFinanciera', positivo: true },
            { campo: 'tipoDeInstrumentoId', valores: [7] },
          ],
        },
        titulo(
          'titulo23',
          'II.3 Por servicios profesionales, consejos, consultorías y / o asesorías:',
          { nota: DESPUES_DE_IMPUESTOS },
        ),
        monto('ingresoPorServiciosProfesionales', 'II.3 Por servicios profesionales'),
        {
          nombre: 'tipoDeServicio',
          etiqueta: 'Tipo de servicio prestado: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'p. ej. Horas clase.',
          visibleSi: { campo: 'ingresoPorServiciosProfesionales', positivo: true },
        },
        titulo('titulo24', 'II.4 Por enajenación de bienes:', { nota: DESPUES_DE_IMPUESTOS }),
        monto('ingresoPorEnajenacionBienes', 'II.4 Por enajenación de bienes'),
        {
          nombre: 'tipoDeBienId',
          etiqueta: 'Tipo de bien enajenado: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'tiposBienEnajenado',
          visibleSi: { campo: 'ingresoPorEnajenacionBienes', positivo: true },
        },
        titulo('titulo25', 'II.5 Otros ingresos no considerados a los anteriores:', {
          nota: DESPUES_DE_IMPUESTOS,
        }),
        monto('ingresoOtrosNoConsiderados', 'II.5 Otros ingresos no considerados'),
        {
          nombre: 'tipoDeIngresoNoConsiderado',
          etiqueta:
            'Especificar tipo de ingreso(Arrendamiento, regalía, sorteos, concursos, donaciones, seguros de vida, etc.): *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'p. ej. VENTA DE GANADO.',
          visibleSi: { campo: 'ingresoOtrosNoConsiderados', positivo: true },
        },
        suma(
          'otrosIngresosTotal',
          'Suma de otros ingresos del declarante del II.1 al II.5',
          (v) =>
            num(v, 'ingresoPorActividadIce') +
            num(v, 'ingresoPorActividadFinanciera') +
            num(v, 'ingresoPorServiciosProfesionales') +
            num(v, 'ingresoPorEnajenacionBienes') +
            num(v, 'ingresoOtrosNoConsiderados'),
        ),
      ],
    },
    {
      titulo: 'Ingreso neto total',
      visibleSi: SI,
      campos: [
        titulo(
          'tituloA',
          'A.INGRESO NETO DEL DECLARANTE RECIBIDO DURANTE EL AÑO INMEDIATO ANTERIOR:',
          { destacado: true, nota: '(Suma del I y II)' },
        ),
        suma(
          'ingresoNeto',
          'A. Ingreso neto del declarante',
          (v) => num(v, 'remuneracionNeta') + num(v, 'otrosIngresosTotal'),
          { etiquetaOculta: true },
        ),
        titulo(
          'tituloB',
          'B.INGRESO NETO DE LA PAREJA Y / O DEPENDIENTES ECONÓMICOS RECIBIDO DURANTE EL AÑO INMEDIATO ANTERIOR:',
          { destacado: true, nota: DESPUES_DE_IMPUESTOS },
        ),
        monto('ingresoNetoPareja', 'B. Ingreso neto de la pareja y / o dependientes económicos'),
        titulo(
          'tituloC',
          'C. TOTAL DE INGRESOS NETOS PERCIBIDOS POR EL DECLARANTE, PAREJA Y / O DEPENDIENTES ECONÓMICOS EL AÑO INMEDIATO ANTERIOR:',
          { destacado: true, nota: '(Suma de A y B)' },
        ),
        suma(
          'totalIngresosDeclarantePareja',
          'C. Total de ingresos netos',
          (v) => num(v, 'ingresoNeto') + num(v, 'ingresoNetoPareja'),
          { etiquetaOculta: true },
        ),
      ],
    },
    {
      titulo: 'Aclaraciones u observaciones',
      visibleSi: SI,
      campos: [
        {
          nombre: 'observaciones',
          etiqueta: 'Aclaraciones / Observaciones:',
          tipo: 'textarea',
          maxLength: 1000,
          ancho: 'completo',
          privado: true,
        },
      ],
    },
  ],
};
