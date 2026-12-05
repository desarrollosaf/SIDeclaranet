import { AVISO_NO_PUBLICO, CampoSeccion, ConfigSeccion } from './tipos';

const num = (v: Record<string, unknown>, c: string): number => Number(v[c] ?? 0);

/** Encabezado que cambia según el tipo de movimiento: conclusión (4), modificación (3) y el resto. */
function encabezado(
  nombre: string,
  textos: { conclusion: string; modificacion: string; otros: string },
): CampoSeccion[] {
  return [
    {
      nombre: `${nombre}Conclusion`,
      etiqueta: textos.conclusion,
      tipo: 'seccionTitulo',
      soloEnTipos: [4],
    },
    {
      nombre: `${nombre}Modificacion`,
      etiqueta: textos.modificacion,
      tipo: 'seccionTitulo',
      soloEnTipos: [3],
    },
    {
      nombre: `${nombre}Otros`,
      etiqueta: textos.otros,
      tipo: 'seccionTitulo',
      soloEnTipos: [1, 2, 5],
    },
  ];
}

const REMUNERACION =
  'POR SU CARGO PÚBLICO (POR CONCEPTO DE SUELDOS, HONORARIOS COMPENSACIONES, BONOS Y OTRAS PRESTACIONES)';

export const INGRESOS: ConfigSeccion = {
  clave: 'ingresos',
  titulo: 'Ingresos netos del declarante, pareja y / o dependientes económicos',
  subtituloPorTipo: {
    1: '(SITUACIÓN ACTUAL)',
    2: '(SITUACIÓN ACTUAL)',
    3: '(ENTRE EL 1 DE ENERO Y EL 31 DE DICIEMBRE DEL AÑO INMEDIATO ANTERIOR)',
    4: 'INGRESOS NETOS DEL AÑO EN CURSO A LA FECHA DE CONCLUSIÓN DEL EMPLEO, CARGO O COMISIÓN DEL DECLARANTE, PAREJA Y / O DEPENDIENTES ECONÓMICOS',
    5: '(SITUACIÓN ACTUAL)',
  },
  aviso: AVISO_NO_PUBLICO,
  instrucciones:
    'Capturar cantidades libres de impuestos, sin comas, sin puntos, sin centavos y sin ceros a la izquierda.',
  ayuda: [
    'Remuneración neta del declarante por su cargo público (por concepto de sueldos, honorarios, compensaciones, bonos y otras prestaciones) (Cantidades netas después de impuestos). Es el ingreso neto que recibe el declarante incluyendo bonos, compensaciones u otras prestaciones, se recomienda manifestar la cantidad que se encuentra en su recibo de nómina.',
    'Otros ingresos del declarante. Por actividad industrial, comercial y/o empresarial (después de impuestos): señalar el monto neto por alguna o algunas de las actividades descritas. Nombre o razón social: proporcionar el nombre, razón social o denominación del negocio, en el cual se lleva a cabo la actividad o alguna de las actividades antes mencionadas por la cual se genera el ingreso. Tipo de negocio: señalar el tipo de negocio por el cual obtuvo el ingreso.',
    'Por actividad financiera (rendimientos o ganancias) (después de impuestos). Señalar el monto neto, de los rendimientos o ganancias que en su caso se hayan generado por su actividad financiera. Tipo de instrumento que generó el rendimiento o ganancia: deberá seleccionar el instrumento que generó el rendimiento o ganancia de las siguientes opciones: capital, fondos de inversión, organizaciones privadas, seguro de separación individualizado, valores bursátiles, bonos y/u otros (especifique).',
    'Por servicios profesionales, consejos, consultorías y/o asesorías (después de impuestos). Señalar el monto neto, que obtenga derivado de servicios profesionales distintos al empleo, cargo o comisión que desempeñe, por su participación en consejos o consultorías, y/o por asesorías que le generen alguna remuneración económica. Tipo de servicio prestado: indicar el tipo de servicio que otorga, el tipo de participación en los consejos o consultorías, así como el tipo de asesorías que llevo a cabo.',
    'Otros ingresos no considerados a los anteriores (después de impuestos). Señalar el monto neto, de algún otro ingreso que no esté considerado en los numerales que anteceden. Especificar tipo de ingreso: indicar si el ingreso derivó de arrendamiento, regalía, sorteos, concursos, donaciones, seguro de vida o algún otro concepto distinto no considerado en los rubros anteriores.',
    'Ingreso mensual neto del declarante. Este rubro se llenará automáticamente.',
    'Ingreso neto de la pareja y/o dependientes económicos (después de impuestos).',
    'Total de ingresos netos percibidos por el declarante, pareja y/o dependientes económicos. Este rubro se llenará automáticamente.',
    'Aclaraciones / Observaciones. En este espacio podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
  campos: [
    ...encabezado('tituloI', {
      conclusion: `I. REMUNERACIÓN NETA DEL AÑO EN CURSO A LA FECHA DE CONCLUSIÓN DEL EMPLEO, CARGO O COMISIÓN DEL DECLARANTE ${REMUNERACION}`,
      modificacion: `I. REMUNERACIÓN ANUAL NETA DEL DECLARANTE ${REMUNERACION}`,
      otros: `I. REMUNERACIÓN MENSUAL NETA DEL DECLARANTE ${REMUNERACION}`,
    }),
    {
      nombre: 'ingresoMensualPublico',
      etiqueta: 'Remuneración neta ($) (cantidades netas después de impuestos): *',
      tipo: 'moneda',
      requerido: true,
      placeholder: 'SUBTOTAL I',
    },
    {
      nombre: 'tituloIIOtros14',
      etiqueta: 'II. OTROS INGRESOS DEL DECLARANTE (SUMA DEL II.1 AL II.4)',
      tipo: 'seccionTitulo',
      soloEnTipos: [1],
    },
    {
      nombre: 'tituloIIOtros15',
      etiqueta: 'II. OTROS INGRESOS DEL DECLARANTE (SUMA DEL II.1 AL II.5)',
      tipo: 'seccionTitulo',
      ocultoEnTipos: [1],
    },
    {
      nombre: 'titulo21',
      etiqueta:
        'II.1. Por actividad industrial, comercial y / o empresarial (después de impuestos):',
      tipo: 'seccionTitulo',
    },
    {
      nombre: 'ingresoPorActividadIce',
      etiqueta: 'Monto ($):',
      tipo: 'moneda',
      placeholder: 'P. EJ. $1000',
    },
    {
      nombre: 'nombreRazonSocial',
      etiqueta: 'Nombre o razón social: *',
      tipo: 'texto',
      requerido: true,
      maxLength: 255,
      placeholder: 'P. EJ. DESARROLLO S.A DE C.V.',
      visibleSi: { campo: 'ingresoPorActividadIce', noVacio: true },
    },
    {
      nombre: 'tipoDeNegocio',
      etiqueta: 'Tipo de negocio: *',
      tipo: 'texto',
      requerido: true,
      maxLength: 255,
      placeholder: 'P. EJ. DESARROLLO Y COMERCIALIZACIÓN DE SISTEMAS',
      visibleSi: { campo: 'ingresoPorActividadIce', noVacio: true },
    },
    {
      nombre: 'titulo22',
      etiqueta: 'II.2 Por actividad financiera (rendimientos o ganancias) (después de impuestos):',
      tipo: 'seccionTitulo',
    },
    {
      nombre: 'ingresoPorActividadFinanciera',
      etiqueta: 'Monto ($):',
      tipo: 'moneda',
      placeholder: 'P. EJ. $1000',
    },
    {
      nombre: 'tipoDeInstrumento',
      etiqueta: 'Tipo de instrumento que generó el rendimiento o ganancia: *',
      tipo: 'select',
      requerido: true,
      catalogo: 'tiposInstrumento',
      visibleSi: { campo: 'ingresoPorActividadFinanciera', noVacio: true },
    },
    {
      nombre: 'especifiqueInstrumento',
      etiqueta: 'Especifique: *',
      tipo: 'texto',
      requerido: true,
      maxLength: 255,
      placeholder: 'EJ. MONEDAS DIGITALES',
      visibleSi: [
        { campo: 'ingresoPorActividadFinanciera', noVacio: true },
        { campo: 'tipoDeInstrumento', valores: [7] },
      ],
    },
    {
      nombre: 'titulo23',
      etiqueta:
        'II.3 Por servicios profesionales, consejos, consultorías y / o asesorías (después de impuestos):',
      tipo: 'seccionTitulo',
    },
    {
      nombre: 'ingresoPorServiciosProfesionales',
      etiqueta: 'Monto ($):',
      tipo: 'moneda',
      placeholder: 'P. EJ. $1000',
    },
    {
      nombre: 'tipoDeServicio',
      etiqueta: 'Tipo de servicio prestado: *',
      tipo: 'texto',
      requerido: true,
      maxLength: 255,
      placeholder: 'P. EJ. HORAS CLASE',
      visibleSi: { campo: 'ingresoPorServiciosProfesionales', noVacio: true },
    },
    // La enajenación no existe en la declaración inicial.
    {
      nombre: 'titulo24',
      etiqueta: 'II.4 Por enajenación de bienes (después de impuestos):',
      tipo: 'seccionTitulo',
      ocultoEnTipos: [1],
    },
    {
      nombre: 'ingresoEnajenacion',
      etiqueta: 'Monto ($):',
      tipo: 'moneda',
      placeholder: 'P. EJ. $1000',
      ocultoEnTipos: [1],
    },
    {
      nombre: 'tipoBienEnajenadoId',
      etiqueta: 'Tipo de bien enajenado: *',
      tipo: 'select',
      requerido: true,
      catalogo: 'tiposBienEnajenado',
      ocultoEnTipos: [1],
      visibleSi: { campo: 'ingresoEnajenacion', noVacio: true },
    },
    {
      nombre: 'tituloOtros4',
      etiqueta: 'II.4 Otros ingresos no considerados a los anteriores (después de impuestos):',
      tipo: 'seccionTitulo',
      soloEnTipos: [1],
    },
    {
      nombre: 'tituloOtros5',
      etiqueta: 'II.5 Otros ingresos no considerados a los anteriores (después de impuestos):',
      tipo: 'seccionTitulo',
      ocultoEnTipos: [1],
    },
    { nombre: 'ingresoOtros', etiqueta: 'Monto ($):', tipo: 'moneda', placeholder: 'P. EJ. $1000' },
    {
      nombre: 'tipoDeIngreso',
      etiqueta:
        'Especificar tipo de ingreso (Arrendamiento, regalía, sorteos, concursos, donaciones, seguros de vida, etc.): *',
      tipo: 'texto',
      requerido: true,
      maxLength: 255,
      placeholder: 'P. EJ. HORAS CLASE',
      visibleSi: { campo: 'ingresoOtros', noVacio: true },
    },
    {
      nombre: 'ingresoMensualSuma',
      etiqueta: 'Suma de otros ingresos del declarante ($):',
      tipo: 'calculado',
      formula: (v) =>
        num(v, 'ingresoPorActividadIce') +
        num(v, 'ingresoPorActividadFinanciera') +
        num(v, 'ingresoPorServiciosProfesionales') +
        num(v, 'ingresoEnajenacion') +
        num(v, 'ingresoOtros'),
    },
    ...encabezado('tituloA', {
      conclusion:
        'A. INGRESOS DEL DECLARANTE DEL AÑO EN CURSO A LA FECHA DE CONCLUSIÓN DEL EMPLEO, CARGO O COMISIÓN (SUMA DE I Y II):',
      modificacion: 'A. INGRESO ANUAL NETO DEL DECLARANTE (SUMA DE I Y II):',
      otros: 'A. INGRESO MENSUAL NETO DEL DECLARANTE (SUMA DE I Y II):',
    }),
    {
      nombre: 'ingresoMensualNeto',
      etiqueta: 'Ingreso neto del declarante ($):',
      tipo: 'calculado',
      formula: (v) => num(v, 'ingresoMensualPublico') + num(v, 'ingresoMensualSuma'),
    },
    ...encabezado('tituloB', {
      conclusion:
        'B. INGRESOS DEL AÑO EN CURSO A LA FECHA DE CONCLUSIÓN DEL EMPLEO, CARGO O COMISIÓN DE LA PAREJA Y / O DEPENDIENTES ECONÓMICOS (DESPUÉS DE IMPUESTOS):',
      modificacion:
        'B. INGRESO ANUAL NETO DE LA PAREJA Y / O DEPENDIENTES ECONÓMICOS (DESPUÉS DE IMPUESTOS):',
      otros:
        'B. INGRESO MENSUAL NETO DE LA PAREJA Y / O DEPENDIENTES ECONÓMICOS (DESPUÉS DE IMPUESTOS):',
    }),
    {
      nombre: 'ingresoMensualNetoPareja',
      etiqueta: 'Ingreso neto de la pareja y / o dependientes ($):',
      tipo: 'moneda',
      placeholder: 'P. EJ. $1000',
    },
    ...encabezado('tituloC', {
      conclusion:
        'C. TOTAL DE INGRESOS NETOS DEL AÑO EN CURSO A LA FECHA DE CONCLUSIÓN DEL EMPLEO, CARGO O COMISIÓN PERCIBIDOS POR EL DECLARANTE, PAREJA Y / O DEPENDIENTES ECONÓMICOS (SUMA DE A Y B):',
      modificacion:
        'C. TOTAL DE INGRESOS ANUALES NETOS PERCIBIDOS POR EL DECLARANTE, PAREJA Y / O DEPENDIENTES ECONÓMICOS (SUMA DE A Y B):',
      otros:
        'C. TOTAL DE INGRESOS MENSUALES NETOS PERCIBIDOS POR EL DECLARANTE, PAREJA Y / O DEPENDIENTES ECONÓMICOS (SUMA DE A Y B):',
    }),
    {
      nombre: 'totalIngresosDeclarantePareja',
      etiqueta: 'Total de ingresos netos ($):',
      tipo: 'calculado',
      formula: (v) => num(v, 'ingresoMensualNeto') + num(v, 'ingresoMensualNetoPareja'),
    },
    {
      nombre: 'aclaracionesObservaciones',
      etiqueta: 'Aclaraciones / Observaciones:',
      tipo: 'textarea',
      maxLength: 1000,
      ancho: 'completo',
      privado: true,
    },
  ],
};
