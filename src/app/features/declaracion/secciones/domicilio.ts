import { ConfigSeccion } from './tipos';

export const DOMICILIO: ConfigSeccion = {
  clave: 'domicilio',
  titulo: 'Domicilio del declarante',
  ayuda: [
    'Deberá proporcionar los datos relativos al lugar en el que reside actualmente.',
    'Ingresar los siguientes datos: calle, número exterior, número interior/piso (si aplica), colonia/localidad, municipio o alcaldía, entidad federativa y código postal.',
    'Aclaraciones / Observaciones. En este espacio podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
  ],
  campos: [],
  grupos: [
    {
      titulo: 'Domicilio',
      campos: [
        {
          nombre: 'calle',
          privado: true,
          etiqueta: 'Calle: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Calle Ejemplo',
        },
        {
          nombre: 'numExt',
          privado: true,
          etiqueta: 'Número exterior: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: '123',
        },
        {
          nombre: 'numInt',
          privado: true,
          etiqueta: 'Número interior / Piso:',
          tipo: 'texto',
          maxLength: 255,
          placeholder: '3B',
        },
        {
          nombre: 'entidadId',
          etiqueta: 'Entidad federativa: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'entidades',
        },
        {
          nombre: 'municipioId',
          etiqueta: 'Municipio / Alcaldía: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'municipios',
          dependiente: { campo: 'entidadId', catalogo: 'municipios' },
        },
        {
          nombre: 'colonia',
          privado: true,
          etiqueta: 'Colonia / Localidad: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Colonia Ejemplo',
        },
        {
          nombre: 'codigoPostal',
          privado: true,
          etiqueta: 'Código postal:',
          tipo: 'texto',
          maxLength: 5,
          patron: '^[0-9]{5}$',
          mensajePatron: 'Captura el código postal a 5 dígitos.',
          placeholder: '00000',
        },
      ],
    },
    {
      titulo: 'Aclaraciones u observaciones',
      campos: [
        {
          nombre: 'observaciones',
          privado: true,
          etiqueta: 'Aclaraciones / Observaciones:',
          tipo: 'textarea',
          maxLength: 255,
          ancho: 'completo',
        },
      ],
    },
  ],
};
