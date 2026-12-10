import { AVISO_NO_PUBLICO, ConfigSeccion } from './tipos';

const num = (v: Record<string, unknown>, c: string): number => Number(v[c] ?? 0);
const SI: { campo: string; valores: number[] } = { campo: 'fueServidorPublico', valores: [1] };

export const FUE_SERVIDOR_PUBLICO: ConfigSeccion = {
  clave: 'fue-servidor-publico',
  // Instrucciones y aviso solo con «Sí».
  textosSi: SI,
  titulo: '¿Te desempeñaste como servidor público en el año inmediato anterior?',
  aviso: AVISO_NO_PUBLICO,
  instrucciones:
    'Capturar cantidades libres de impuestos, sin comas, puntos, centavos y ceros a la izquierda.',
  ayuda: [
    'Fecha de inicio. Señalar la fecha en que ingresó al cargo.',
    'Fecha de conclusión. Señalar la fecha en que concluyó el encargo.',
    'Remuneración neta del declarante, recibida durante el tiempo en el que se desempeñó como servidor público en el año inmediato anterior (por conceptos de sueldos, aguinaldos, honorarios, compensaciones, bonos, aguinaldos y otras prestaciones) (cantidades netas después de impuestos). Declarar el monto neto que obtuvo durante el tiempo que se desempeñó como servidor público el año inmediato anterior. Este monto deberá incluir sueldo, honorarios, compensaciones, bonos, aguinaldos y otras prestaciones.',
    'Otros ingresos del declarante recibidos durante el año inmediato anterior. Este rubro se llena automáticamente.',
    'Por actividad industrial, comercial y / o empresarial (después de impuestos). Señalar el monto neto recibido durante el año inmediato anterior, por alguna o algunas de las actividades descritas. Nombre o razón social: proporcionar el nombre, razón social o denominación del negocio, en el cual se lleva a cabo la actividad o alguna de las actividades antes mencionadas por la cual se generó el ingreso. Tipo de negocio: señalar el tipo de negocio por el cual obtuvo el ingreso.',
    'Por actividad financiera (rendimientos o ganancias) (después de impuestos). Señalar el monto neto recibido durante el año inmediato anterior, de los rendimientos o ganancias que en su caso se hayan generado por su actividad financiera. Tipo de instrumento que generó el rendimiento o ganancia: seleccionar el instrumento que generó el rendimiento o ganancia de las siguientes opciones: capital, fondos de inversión, organizaciones privadas, seguro de separación individualizado, valores bursátiles, bonos y / u otros (especifique).',
    'Por servicios profesionales, consejos, consultorías y / o asesorías (después de impuestos). Señalar el monto neto recibido durante el año inmediato anterior, que obtuvo derivado de servicios profesionales distintos al empleo, cargo o comisión que desempeñe, por su participación en consejos o consultorías, y / o por asesorías que le generen alguna remuneración económica. Tipo de servicio prestado: indicar el tipo de servicio que prestó, el tipo de participación en los consejos o consultorías, así como el tipo de asesorías que llevo a cabo.',
    'Por enajenación de bienes (después de impuestos). Proporcionar el monto neto recibido durante el año inmediato anterior, por la venta de algún bien inmueble, vehículo y / o mueble. Tipo de bien enajenado: señalar el tipo de bien vendido inmueble, vehículo o mueble.',
    'Otros ingresos no considerados a los anteriores (después de impuestos). Señalar el monto neto recibido durante el año inmediato anterior, por algún otro ingreso que no esté considerado en los numerales que anteceden. Especificar tipo de ingreso: indicar si el ingreso derivó de arrendamiento, regalía, sorteo, concurso, donación, seguro de vida o alguno distinto no considerado en los rubros anteriores.',
    'Ingreso neto del declarante recibido durante el año inmediato anterior. Este rubro se llenará automáticamente.',
    'Ingreso neto de la pareja y / o dependientes económicos recibidos durante el año inmediato anterior (después de impuestos). Proporcionar el monto o los montos recibidos por la pareja y / o dependientes económicos, durante el año inmediato anterior.',
    'Total de ingresos netos percibidos por el declarante, pareja y / o dependientes económicos el año inmediato anterior. Este rubro se llenará automáticamente.',
    'Aclaraciones / Observaciones. En este espacio el declarante podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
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
    },
  ],
  grupos: [
    {
      visibleSi: SI,
      campos: [
        // Hasta el 31 de diciembre del año anterior (lo valida el servidor).
        { nombre: 'fechaInicio', etiqueta: 'Fecha de inicio: *', tipo: 'fecha', requerido: true },
        {
          nombre: 'fechaConclusion',
          etiqueta: 'Fecha de conclusión: *',
          tipo: 'fecha',
          requerido: true,
        },
        {
          nombre: 'tituloI',
          etiqueta:
            'I. REMUNERACIÓN NETA DEL DECLARANTE, RECIBIDA DURANTE EL TIEMPO EN EL QUE SE DESEMPEÑÓ COMO SERVIDOR PÚBLICO EN EL AÑO INMEDIATO ANTERIOR (POR CONCEPTO DE SUELDOS, HONORARIOS, COMPENSACIONES, BONOS, AGUINALDOS Y OTRAS PRESTACIONES) (CANTIDADES NETAS DESPUÉS DE IMPUESTOS)',
          tipo: 'seccionTitulo',
        },
        {
          nombre: 'remuneracionNeta',
          etiqueta: 'Remuneración neta ($): *',
          tipo: 'moneda',
          requerido: true,
          placeholder: '15,000.00',
        },
        {
          nombre: 'tituloII',
          etiqueta:
            'II. OTROS INGRESOS DEL DECLARANTE RECIBIDOS DURANTE EL TIEMPO EN EL QUE SE DESEMPEÑÓ COMO SERVIDOR PÚBLICO EN EL AÑO INMEDIATO ANTERIOR (SUMA DEL II.1 AL II.5)',
          tipo: 'seccionTitulo',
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
          placeholder: '15,000.00',
        },
        {
          nombre: 'nombreRazonSocial',
          etiqueta: 'Nombre o razón social: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Empresa Ejemplo, S.A. de C.V.',
          visibleSi: { campo: 'ingresoPorActividadIce', noVacio: true },
        },
        {
          nombre: 'tipoDeNegocio',
          etiqueta: 'Tipo de negocio: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Venta de abarrotes',
          visibleSi: { campo: 'ingresoPorActividadIce', noVacio: true },
        },
        {
          nombre: 'titulo22',
          etiqueta:
            'II.2 Por actividad financiera (rendimientos o ganancias) (después de impuestos):',
          tipo: 'seccionTitulo',
        },
        {
          nombre: 'ingresoPorActividadFinanciera',
          etiqueta: 'Monto ($):',
          tipo: 'moneda',
          placeholder: '15,000.00',
        },
        {
          nombre: 'tipoDeInstrumentoId',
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
          visibleSi: [
            { campo: 'ingresoPorActividadFinanciera', noVacio: true },
            { campo: 'tipoDeInstrumentoId', valores: [7] },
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
          placeholder: '15,000.00',
        },
        {
          nombre: 'tipoDeServicio',
          etiqueta: 'Tipo de servicio prestado: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Clases particulares',
          visibleSi: { campo: 'ingresoPorServiciosProfesionales', noVacio: true },
        },
        {
          nombre: 'titulo24',
          etiqueta: 'II.4 Por enajenación de bienes (después de impuestos):',
          tipo: 'seccionTitulo',
        },
        {
          nombre: 'ingresoPorEnajenacionBienes',
          etiqueta: 'Monto ($):',
          tipo: 'moneda',
          placeholder: '15,000.00',
        },
        {
          nombre: 'tipoDeBienId',
          etiqueta: 'Tipo de bien enajenado: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'tiposBienEnajenado',
          visibleSi: { campo: 'ingresoPorEnajenacionBienes', noVacio: true },
        },
        {
          nombre: 'titulo25',
          etiqueta: 'II.5 Otros ingresos no considerados a los anteriores (después de impuestos):',
          tipo: 'seccionTitulo',
        },
        {
          nombre: 'ingresoOtrosNoConsiderados',
          etiqueta: 'Monto ($):',
          tipo: 'moneda',
          placeholder: '15,000.00',
        },
        {
          nombre: 'tipoDeIngresoNoConsiderado',
          etiqueta:
            'Especificar tipo de ingreso (Arrendamiento, regalía, sorteos, concursos, donaciones, seguros de vida, etc.): *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Renta de un local',
          visibleSi: { campo: 'ingresoOtrosNoConsiderados', noVacio: true },
        },
        {
          nombre: 'otrosIngresosTotal',
          etiqueta: 'Suma de otros ingresos del declarante del II.1 al II.5 ($):',
          tipo: 'calculado',
          formula: (v) =>
            num(v, 'ingresoPorActividadIce') +
            num(v, 'ingresoPorActividadFinanciera') +
            num(v, 'ingresoPorServiciosProfesionales') +
            num(v, 'ingresoPorEnajenacionBienes') +
            num(v, 'ingresoOtrosNoConsiderados'),
        },
        {
          nombre: 'tituloA',
          etiqueta:
            'A. INGRESO NETO DEL DECLARANTE RECIBIDO DURANTE EL AÑO INMEDIATO ANTERIOR (SUMA DE I Y II):',
          tipo: 'seccionTitulo',
        },
        {
          nombre: 'ingresoNeto',
          etiqueta: 'Ingreso neto del declarante ($):',
          tipo: 'calculado',
          formula: (v) => num(v, 'remuneracionNeta') + num(v, 'otrosIngresosTotal'),
        },
        {
          nombre: 'tituloB',
          etiqueta:
            'B. INGRESO NETO DE LA PAREJA Y / O DEPENDIENTES ECONÓMICOS RECIBIDO DURANTE EL AÑO INMEDIATO ANTERIOR (DESPUÉS DE IMPUESTOS):',
          tipo: 'seccionTitulo',
        },
        {
          nombre: 'ingresoNetoPareja',
          etiqueta: 'Ingreso neto de la pareja y / o dependientes ($):',
          tipo: 'moneda',
          placeholder: '15,000.00',
        },
        {
          nombre: 'tituloC',
          etiqueta:
            'C. TOTAL DE INGRESOS NETOS PERCIBIDOS POR EL DECLARANTE, PAREJA Y / O DEPENDIENTES ECONÓMICOS EL AÑO INMEDIATO ANTERIOR (SUMA DE A Y B):',
          tipo: 'seccionTitulo',
        },
        {
          nombre: 'totalIngresosDeclarantePareja',
          etiqueta: 'Total de ingresos netos ($):',
          tipo: 'calculado',
          formula: (v) => num(v, 'ingresoNeto') + num(v, 'ingresoNetoPareja'),
        },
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
