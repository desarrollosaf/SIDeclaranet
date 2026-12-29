import { ConfigSeccion } from './tipos';

// tipo_monedas.id del peso mexicano (101).
const MONEDA_MXN = 101;

// Donativos (donativos/*): intereses, múltiple. Todo el formulario viejo va resaltado.
export const DONATIVOS: ConfigSeccion = {
  clave: 'donativos',
  titulo: 'Donativos',
  subtitulo: 'Hasta los últimos dos años',
  // Renglones «Agregar» / «Ninguno» de la lista (texto propio, sin «pulse»).
  leyendas: {
    agregar: 'Seleccione si desea adicionar información de donativos.',
    ninguno: 'Seleccione si no tiene donativos.',
    conRegistros:
      'Seleccione si desea agregar otro registro de donativos; de lo contrario, vaya al siguiente apartado.',
  },
  ayuda: [
    'Deberá declarar los donativos realizados o recibidos por el declarante, cónyuge, concubina, concubinario, familiares hasta en segundo grado y/o dependientes económicos, así como los que hubieran realizado a fundaciones u organizaciones no lucrativas de las que forma parte el declarante.',
    'Se entiende por donación: Acto libre, por el cual una persona entrega de manera gratuita un bien de su propiedad o una suma de dinero a favor de un familiar, amigo, organizaciones o cualquier otra persona física o moral.',
    'Se entiende como familiares consanguíneos hasta el segundo grado, por consanguinidad, a los siguientes: padre, madre, hijo, abuelos, hermanos y nietos.',
    'Deberá declarar los donativos realizados por el declarante, cónyuge, concubina, concubinario, familiares hasta en segundo grado y/o dependientes económicos, así como los que hubieran realizado a fundaciones u organizaciones no lucrativa de las que forma parte el declarante.',
    'Deberá declarar los donativos que fueron recibidos por el declarante, cónyuge, concubina, concubinario, familiares hasta en segundo grado y/o dependientes económicos.',
    'Deberá declarar si el donativo realizado o recibido fue monetario, en especie o de otro tipo, en caso de elegir otro, deberá especificar.',
    'Deberá declarar la cantidad y tipo de moneda en que se realizó la donación por el declarante, cónyuge, concubina, concubinario, familiares hasta en segundo grado y / o dependientes económicos, así como los que hubieran realizado a fundaciones u organizaciones no lucrativas de las que forma parte el declarante.',
    'Deberá declarar la cantidad y tipo de moneda en que se recibió por el declarante, cónyuge, concubina, concubinario, familiares hasta en segundo grado y/o dependientes económicos.',
    'Deberá declarar la cantidad y tipo de moneda en que se recibió por el declarante, cónyuge, concubina, concubinario, familiares hasta en segundo grado y/o dependientes económicos.',
    'Aclaraciones / Observaciones. En este espacio podrá realizar las aclaraciones u observaciones que consideren pertinentes respecto de algunos o algunos de los incisos de este apartado.',
  ],
  columnas: [
    { campo: 'tipoDonativosId', titulo: 'Tipo de donativo' },
    { campo: 'titularId', titulo: 'Titular del donativo' },
    { campo: 'formaRecepcionId', titulo: 'Forma de recepción' },
    { campo: 'montoDonativo', titulo: 'Monto' },
  ],
  campos: [],
  grupos: [
    {
      titulo: 'Donativo',
      campos: [
        {
          nombre: 'tipoDonativosId',
          etiqueta: 'Tipos de donativos: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'tiposDonativo',
          privado: true,
        },
        {
          nombre: 'titularId',
          etiqueta: 'Títular del donativo: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'titulares',
          privado: true,
        },
        {
          nombre: 'especifiqueDependiente',
          etiqueta: 'Especifique: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Sobrino',
          privado: true,
          // tipo_titular_donativos 7 = dependiente.
          visibleSi: { campo: 'titularId', valores: [7] },
        },
        {
          nombre: 'especifiqueFundacion',
          etiqueta: 'Especifique: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Fundación Ejemplo, A.C.',
          privado: true,
          // tipo_titular_donativos 20 = fundación u organización.
          visibleSi: { campo: 'titularId', valores: [20] },
        },
      ],
    },
    {
      titulo: 'Recepción y monto',
      campos: [
        {
          nombre: 'formaRecepcionId',
          etiqueta: 'Forma de recepción del donativo: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'formasRecepcion',
          privado: true,
        },
        {
          nombre: 'especifiqueOtro',
          etiqueta: 'Especifique otro: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Transferencia en criptomonedas',
          privado: true,
          // forma_recepcion_donativos 3 = otro.
          visibleSi: { campo: 'formaRecepcionId', valores: [3] },
        },
        {
          nombre: 'especifiqueDonativo',
          etiqueta: 'Especifique el donativo: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Ropa y víveres',
          privado: true,
          // forma_recepcion_donativos 2 = en especie.
          visibleSi: { campo: 'formaRecepcionId', valores: [2] },
        },
        {
          nombre: 'montoDonativo',
          etiqueta: 'Monto aproximado del donativo: *',
          tipo: 'moneda',
          requerido: true,
          privado: true,
        },
        {
          nombre: 'tipoMondedaId',
          etiqueta: 'Tipo de moneda: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'monedas',
          privado: true,
          // MXN, como el viejo (solo en altas).
          valorInicial: MONEDA_MXN,
        },
      ],
    },
    {
      titulo: 'Aclaraciones u observaciones',
      campos: [
        {
          nombre: 'observaciones',
          etiqueta: 'Aclaraciones / Observaciones:',
          tipo: 'textarea',
          maxLength: 500,
          ancho: 'completo',
          privado: true,
        },
      ],
    },
  ],
};
