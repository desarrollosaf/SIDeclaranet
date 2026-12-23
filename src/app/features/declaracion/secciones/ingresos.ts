import { CampoSeccion, ConfigSeccion } from './tipos';

const num = (v: Record<string, unknown>, c: string): number => Number(v[c] ?? 0);

/** Encabezado que cambia según el tipo de movimiento: conclusión (4), modificación (3) y el resto. */
function encabezado(
  nombre: string,
  textos: { conclusion: string; modificacion: string; otros: string },
  extra: Partial<CampoSeccion> = {},
): CampoSeccion[] {
  return [
    {
      nombre: `${nombre}Conclusion`,
      etiqueta: textos.conclusion,
      tipo: 'seccionTitulo',
      soloEnTipos: [4],
      ...extra,
    },
    {
      nombre: `${nombre}Modificacion`,
      etiqueta: textos.modificacion,
      tipo: 'seccionTitulo',
      soloEnTipos: [3],
      ...extra,
    },
    {
      nombre: `${nombre}Otros`,
      etiqueta: textos.otros,
      tipo: 'seccionTitulo',
      soloEnTipos: [1, 2, 5],
      ...extra,
    },
  ];
}

const DESPUES_DE_IMPUESTOS = '(Después de impuestos).';

/** Monto que va en el renglón de su encabezado (la etiqueta solo la leen los lectores de pantalla). */
function monto(nombre: string, etiqueta: string, extra: Partial<CampoSeccion> = {}): CampoSeccion {
  return { nombre, etiqueta, tipo: 'moneda', etiquetaOculta: true, ...extra };
}

// Textos tal cual el formulario del Declaranet anterior (views/ingresosNetos/form).
const REMUNERACION =
  'POR SU CARGO PÚBLICO (POR CONCEPTO DE SUELDOS, HONORARIOS COMPENSACIONES, BONOS Y OTRAS PRESTACIONES)';

export const INGRESOS: ConfigSeccion = {
  clave: 'ingresos',
  titulo: 'Ingresos netos del declarante, pareja y / o dependientes económicos',
  subtituloPorTipo: {
    1: 'Situación actual',
    2: 'Situación actual',
    3: 'Del 1 de enero al 31 de diciembre del año anterior',
    4: 'Año en curso, hasta la conclusión',
    5: 'Situación actual',
  },
  instruccionesPorTipo: {
    4: 'Ingresos netos del año en curso a la fecha de conclusión del empleo, cargo o comisión del declarante, pareja y / o dependientes económicos. Capturar cantidades libres de impuestos y sin ceros a la izquierda. El sistema agrega las comas de miles; los centavos se capturan con punto decimal.',
  },
  instrucciones:
    'Capturar cantidades libres de impuestos y sin ceros a la izquierda. El sistema agrega las comas de miles; los centavos se capturan con punto decimal.',
  ayuda: [
    'Remuneración neta del declarante por su cargo público (por concepto de sueldos, honorarios, compensaciones, bonos y otras prestaciones) (Cantidades netas después de impuestos). Es el ingreso neto que recibe el declarante incluyendo bonos, compensaciones u otras prestaciones, se recomienda manifestar la cantidad que se encuentra en su recibo de nómina.',
    'Otros ingresos del declarante.',
    [
      'Por actividad industrial, comercial y/o empresarial (después de impuestos). Señalar el monto neto por alguna o algunas de las actividades descritas.',
      [
        'Nombre o razón social. Proporcionar el nombre, razón social o denominación del negocio, en el cual se lleva a cabo la actividad o alguna de las actividades antes mencionadas por la cual se genera el ingreso.',
        'Tipo de negocio. Señalar el tipo de negocio por el cual obtuvo el ingreso.',
      ],
      'Por actividad financiera (rendimientos o ganancias) (después de impuestos). Señalar el monto neto, de los rendimientos o ganancias que en su caso se hayan generado por su actividad financiera.',
      [
        'Tipo de instrumento que generó el rendimiento o ganancia. Deberá seleccionar el instrumento que generó el rendimiento o ganancia de las siguientes opciones: capital, fondos de inversión, organizaciones privadas, seguro de separación individualizado, valores bursátiles, bonos y/u otros (especifique).',
      ],
      'Por servicios profesionales, consejos, consultorías y/o asesorías (después de impuestos). Señalar el monto neto, que obtenga derivado de servicios profesionales distintos al empleo, cargo o comisión que desempeñe, por su participación en consejos o consultorías, y/o por asesorías que le generen alguna remuneración económica.',
      [
        'Tipo de servicio prestado. Indicar el tipo de servicio que otorga, el tipo de participación en los consejos o consultorías, así como el tipo de asesorías que llevo a cabo.',
      ],
      'Otros ingresos no considerados a los anteriores (después de impuestos). Señalar el monto neto, de algún otro ingreso que no esté considerado en los numerales que anteceden.',
      [
        'Especificar tipo de ingreso. Indicar si el ingreso derivó de arrendamiento, regalía, sorteos, concursos, donaciones, seguro de vida o algún otro concepto distinto no considerado en los rubros anteriores.',
      ],
    ],
    'Ingreso mensual neto del declarante. Este rubro se llenará automáticamente.',
    'Ingreso neto de la pareja y/o dependientes económicos (después de impuestos). Este rubro se llena automáticamente.',
    'Total de ingresos netos percibidos por el declarante, pareja y/o dependientes económicos. Este rubro se llenará automáticamente.',
    'Aclaraciones / Observaciones. En este espacio podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
  campos: [],
  montosEnColumna: true,
  grupos: [
    {
      titulo: 'Remuneración por cargo público',
      campos: [
        ...encabezado(
          'tituloI',
          {
            conclusion: `I. REMUNERACIÓN NETA DEL AÑO EN CURSO A LA FECHA DE CONCLUSIÓN DEL EMPLEO, CARGO O COMISIÓN DEL DECLARANTE ${REMUNERACION}`,
            modificacion: `I. REMUNERACIÓN ANUAL NETA DEL DECLARANTE ${REMUNERACION}`,
            otros: `I. REMUNERACIÓN MENSUAL NETA DEL DECLARANTE ${REMUNERACION}`,
          },
          { destacado: true, nota: '(Cantidades netas después de impuestos).' },
        ),
        monto(
          'ingresoMensualPublico',
          'I. Remuneración neta del declarante por su cargo público: *',
          {
            requerido: true,
          },
        ),
      ],
    },
    {
      titulo: 'Otros ingresos del declarante',
      campos: [
        {
          nombre: 'tituloIIOtros14',
          etiqueta: 'II. OTROS INGRESOS DEL DECLARANTE (SUMA DEL II.1 AL II.4)',
          tipo: 'seccionTitulo',
          destacado: true,
          soloEnTipos: [1],
        },
        {
          nombre: 'tituloIIOtros15',
          etiqueta: 'II. OTROS INGRESOS DEL DECLARANTE (SUMA DEL II.1 AL II.5)',
          tipo: 'seccionTitulo',
          destacado: true,
          ocultoEnTipos: [1],
        },
        {
          nombre: 'titulo21',
          etiqueta: 'II.1. Por actividad industrial, comercial y / o empresarial:',
          nota: DESPUES_DE_IMPUESTOS,
          tipo: 'seccionTitulo',
        },
        monto(
          'ingresoPorActividadIce',
          'II.1 Por actividad industrial, comercial y / o empresarial',
        ),
        {
          nombre: 'nombreRazonSocial',
          etiqueta: 'Nombre o razón social: *',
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
        {
          nombre: 'titulo22',
          etiqueta: 'II.2 Por actividad financiera (rendimientos o ganancias):',
          nota: DESPUES_DE_IMPUESTOS,
          tipo: 'seccionTitulo',
        },
        monto('ingresoPorActividadFinanciera', 'II.2 Por actividad financiera'),
        {
          nombre: 'tipoDeInstrumento',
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
          placeholder: 'Ej. Monedas digitales',
          visibleSi: [
            { campo: 'ingresoPorActividadFinanciera', positivo: true },
            { campo: 'tipoDeInstrumento', valores: [7] },
          ],
        },
        {
          nombre: 'titulo23',
          etiqueta: 'II.3 Por servicios profesionales, consejos, consultorías y / o asesorías:',
          nota: DESPUES_DE_IMPUESTOS,
          tipo: 'seccionTitulo',
        },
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
        // La enajenación no existe en la declaración inicial.
        {
          nombre: 'titulo24',
          etiqueta: 'II.4 Por enajenación de bienes:',
          nota: DESPUES_DE_IMPUESTOS,
          tipo: 'seccionTitulo',
          ocultoEnTipos: [1],
        },
        monto('ingresoEnajenacion', 'II.4 Por enajenación de bienes', { ocultoEnTipos: [1] }),
        {
          nombre: 'tipoBienEnajenadoId',
          etiqueta: 'Tipo de bien enajenado: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'tiposBienEnajenado',
          ocultoEnTipos: [1],
          visibleSi: { campo: 'ingresoEnajenacion', positivo: true },
        },
        {
          nombre: 'tituloOtros4',
          etiqueta: 'II.4 Otros ingresos no considerados a los anteriores:',
          nota: DESPUES_DE_IMPUESTOS,
          tipo: 'seccionTitulo',
          soloEnTipos: [1],
        },
        {
          nombre: 'tituloOtros5',
          etiqueta: 'II.5 Otros ingresos no considerados a los anteriores:',
          nota: DESPUES_DE_IMPUESTOS,
          tipo: 'seccionTitulo',
          ocultoEnTipos: [1],
        },
        monto('ingresoOtros', 'Otros ingresos no considerados a los anteriores'),
        {
          nombre: 'tipoDeIngreso',
          etiqueta:
            'Especificar tipo de ingreso (Arrendamiento, regalía, sorteos, concursos, donaciones, seguros de vida, etc.): *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'p. ej. Horas clase.',
          visibleSi: { campo: 'ingresoOtros', positivo: true },
        },
        {
          nombre: 'ingresoMensualSuma',
          etiqueta: 'Suma de otros ingresos del declarante del II.1 al II.5',
          etiquetaPorTipo: {
            1: 'Suma de otros ingresos del declarante del II.1 al II.4',
            2: 'Suma de otros ingresos del declarante del II.1 al II.4',
          },
          tipo: 'calculado',
          formula: (v) =>
            num(v, 'ingresoPorActividadIce') +
            num(v, 'ingresoPorActividadFinanciera') +
            num(v, 'ingresoPorServiciosProfesionales') +
            num(v, 'ingresoEnajenacion') +
            num(v, 'ingresoOtros'),
        },
      ],
    },
    {
      titulo: 'Ingreso neto y total',
      campos: [
        ...encabezado(
          'tituloA',
          {
            conclusion:
              'A. INGRESOS DEL DECLARANTE DEL AÑO EN CURSO A LA FECHA DE CONCLUSIÓN DEL EMPLEO, CARGO O COMISIÓN:',
            modificacion: 'A. INGRESO ANUAL NETO DEL DECLARANTE:',
            otros: 'A. INGRESO MENSUAL NETO DEL DECLARANTE:',
          },
          { destacado: true, nota: '(Suma de I y II)' },
        ),
        {
          nombre: 'ingresoMensualNeto',
          etiqueta: 'A. Ingreso neto del declarante',
          etiquetaOculta: true,
          tipo: 'calculado',
          formula: (v) => num(v, 'ingresoMensualPublico') + num(v, 'ingresoMensualSuma'),
        },
        ...encabezado(
          'tituloB',
          {
            conclusion:
              'B. INGRESOS DEL AÑO EN CURSO A LA FECHA DE CONCLUSIÓN DEL EMPLEO, CARGO O COMISIÓN DE LA PAREJA Y / O DEPENDIENTES ECONÓMICOS:',
            modificacion: 'B. INGRESO ANUAL NETO DE LA PAREJA Y / O DEPENDIENTES ECONÓMICOS:',
            otros: 'B. INGRESO MENSUAL NETO DE LA PAREJA Y / O DEPENDIENTES ECONÓMICOS:',
          },
          { destacado: true, nota: DESPUES_DE_IMPUESTOS },
        ),
        monto(
          'ingresoMensualNetoPareja',
          'B. Ingreso neto de la pareja y / o dependientes económicos',
        ),
        ...encabezado(
          'tituloC',
          {
            conclusion:
              'C. TOTAL DE INGRESOS NETOS DEL AÑO EN CURSO A LA FECHA DE CONCLUSIÓN DEL EMPLEO, CARGO O COMISIÓN PERCIBIDOS POR EL DECLARANTE, PAREJA Y / O DEPENDIENTES ECONÓMICOS:',
            modificacion:
              'C. TOTAL DE INGRESOS ANUALES NETOS PERCIBIDOS POR EL DECLARANTE, PAREJA Y / O DEPENDIENTES ECONÓMICOS:',
            otros:
              'C. TOTAL DE INGRESOS MENSUALES NETOS PERCIBIDOS POR EL DECLARANTE, PAREJA Y / O DEPENDIENTES ECONÓMICOS:',
          },
          { destacado: true, nota: '(Suma de A y B)' },
        ),
        {
          nombre: 'totalIngresosDeclarantePareja',
          etiqueta: 'C. Total de ingresos netos',
          etiquetaOculta: true,
          tipo: 'calculado',
          formula: (v) => num(v, 'ingresoMensualNeto') + num(v, 'ingresoMensualNetoPareja'),
        },
      ],
    },
    {
      titulo: 'Aclaraciones u observaciones',
      campos: [
        {
          nombre: 'aclaracionesObservaciones',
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
