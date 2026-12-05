// Textos de «Antes de comenzar» (index/index.blade.php del sistema anterior).

export interface BloqueCriterios {
  titulo: string;
  intro?: string;
  items?: string[];
}

export const DOCUMENTACION_PATRIMONIAL: BloqueCriterios = {
  titulo: 'Documentación sugerida para el llenado de la declaración',
  intro:
    'Para agilizar el llenado de la declaración, se sugiere tener a la vista la siguiente documentación, sin que deba hacerse entrega de la misma:',
  items: [
    'Clave Única de Registro de Población (CURP).',
    'Registro Federal de Contribuyentes (RFC).',
    'Acta de matrimonio.',
    'Comprobante de domicilio.',
    'Documento que acredite el último grado de estudios.',
    'Recibo(s) de nómina del Poder Legislativo y, en su caso, comprobante de otro tipo de ingresos.',
    'Acuse de recibo de la Declaración del Ejercicio de Impuestos Federales.',
    'Escrituras públicas y/o contratos de bienes inmuebles.',
    'Factura de vehículos y bienes muebles.',
    'Contratos y estados de cuenta bancarios.',
    'Contratos y estados de cuenta de gravámenes y adeudos.',
    'Comprobante de sueldo u otro tipo de ingresos de la pareja y/o dependientes económicos.',
    'Actas constitutivas de sociedades y asociaciones.',
  ],
};

export const DOCUMENTACION_INTERESES: BloqueCriterios = {
  titulo: 'Documentación sugerida para el llenado de la declaración de intereses',
  intro:
    'Para agilizar el llenado de la declaración de intereses, es conveniente que, en el momento de la captura, se disponga de la siguiente documentación, entre otra, sin que deba hacerse entrega de la misma:',
  items: [
    'Clave Única de Registro de Población (CURP) emitida por la Secretaría de Gobernación, del declarante y/o del familiar o la persona con la que se tenga vínculo como colaboradores, beneficiarios u otros.',
    'Registro Federal de Contribuyentes (RFC) emitido por el Servicio de Administración Tributaria (SAT), del declarante y/o del familiar o persona con la que se tenga vínculo, colaboradores, beneficiarios u otros.',
    'Escrituras públicas y/o contratos de bienes inmuebles.',
    'Contratos y estados de cuenta bancarios.',
    'Comprobante de percepción de sueldo o de otro tipo de ingreso.',
    'Actas constitutivas de sociedades y asociaciones y montos que percibe en caso de percibirlo.',
    'Nombre del programa de apoyo que recibe. Deberá señalar la información de CADA UNO de los apoyos o beneficios públicos recibidos por el declarante, pareja y/o dependientes económicos.',
    'En caso de tener fideicomisos, tener documento a la vista.',
  ],
};

export const TEXTO_ACLARACION =
  'Con fundamento en el artículo 41 de los Lineamientos de funcionamiento del Sistema Declara Legis net para la presentación de las Declaraciones de Situación Patrimonial y de Intereses de los Servidores Públicos del Poder Legislativo del Estado de México, publicados en el Periódico Oficial «Gaceta del Gobierno» del Estado de México, el 09 de octubre de 2024, hago uso de mi derecho a solicitar la rectificación u omisión de los datos registrados en mi Declaración de Situación Patrimonial y de Intereses, por única vez y BAJO PROTESTA DE DECIR VERDAD, lo realizo en el siguiente tenor:';

export const ARTICULO_41: BloqueCriterios = {
  titulo: 'Artículo 41',
  intro:
    'Las declaraciones presentadas en el Sistema serán definitivas y el declarante solo podrá hacer uso de su derecho a solicitar la rectificación de sus datos cuando sean inexactos, incompletos, desactualizados, inadecuados o excesivos, por única vez en cada modalidad, siempre que no se haya iniciado el procedimiento por evolución; así como la verificación patrimonial y de algún posible conflicto de interés.',
};

// Casos en que no se presenta cada tipo de declaración (solo patrimonial).
export const NO_SE_PRESENTA: BloqueCriterios[] = [
  {
    titulo: 'I. No se presentará declaración inicial:',
    items: [
      'Cuando la persona servidora pública en el mismo ente público sea objeto de un cambio de puesto, nivel, funciones, adscripción, tipo de designación o nombramiento.',
      'Cuando la persona servidora pública reingrese al Poder Legislativo y no hayan transcurrido más de sesenta días naturales de la conclusión de su último cargo.',
      'Cuando la persona servidora pública reingrese al empleo, cargo o comisión con motivo del otorgamiento de una licencia con o sin goce de sueldo, derive de una suspensión en sueldo y/o funciones, o sea resultado de una restitución de derechos como persona servidora pública mediante resolución ejecutoriada firme, expedida por autoridad competente en el ejercicio de sus funciones.',
    ],
  },
  {
    titulo: 'II. No se presentará declaración por modificación:',
    items: [
      'Cuando durante los primeros cinco meses del año las personas servidoras públicas tomen posesión del empleo, cargo o comisión y presenten su declaración de situación patrimonial y de intereses inicial en el mismo período.',
      'Cuando la persona servidora pública concluya su empleo, cargo o comisión en el mes de mayo y hubiese presentado su declaración por conclusión durante el mismo mes.',
    ],
  },
  {
    titulo: 'III. No se presentará declaración por conclusión:',
    items: [
      'Cuando la persona servidora pública en el mismo ente público sea objeto de un cambio de puesto, nivel, funciones, adscripción, tipo de designación o nombramiento.',
      'La persona servidora pública que se reincorpore al Poder Legislativo antes de sesenta días naturales a la conclusión de su último cargo.',
      'Cuando a la persona servidora pública le sea autorizada una licencia, de conformidad con la normatividad vigente dentro del Poder Legislativo del Estado de México, siempre y cuando no haya sido dada de baja de manera definitiva del ente público o derive de una suspensión el sueldo y/o funciones.',
    ],
  },
];

export const AVISO_ACLARACION =
  'Persona servidora pública: para registrar correctamente sus aclaraciones, redacte la observación en el apartado que corresponda y dé clic al botón Guardar.';
