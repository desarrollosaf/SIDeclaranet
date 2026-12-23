import { CampoSeccion, ConfigSeccion } from './tipos';

const TELEFONO = '^[0-9]{10}$';
const EXTENSION = '^[0-9]{1,6}$';
const CODIGO_POSTAL = '^[0-9]{5}$';

// Domicilio del empleo (el del declarante y el del otro empleo comparten estructura).
function domicilio(prefijo: '' | 'otro'): CampoSeccion[] {
  const n = (base: string) => (prefijo ? prefijo + base[0].toUpperCase() + base.slice(1) : base);
  return [
    {
      nombre: n('calle'),
      etiqueta: 'Calle: *',
      tipo: 'texto',
      requerido: true,
      maxLength: 255,
      placeholder: 'Calle Ejemplo',
    },
    {
      nombre: prefijo ? 'otroNumExt' : 'numeroExterior',
      etiqueta: 'Número exterior: *',
      tipo: 'texto',
      requerido: true,
      maxLength: 255,
      placeholder: '123',
    },
    {
      nombre: prefijo ? 'otroNumInt' : 'numeroInterior',
      etiqueta: 'Número interior / Piso:',
      tipo: 'texto',
      maxLength: 255,
      placeholder: '3B',
    },
    {
      nombre: n('entidadId'),
      etiqueta: 'Entidad federativa: *',
      tipo: 'select',
      requerido: true,
      catalogo: 'entidades',
    },
    {
      nombre: n('municipioId'),
      etiqueta: 'Municipio / Alcaldía: *',
      tipo: 'select',
      requerido: true,
      catalogo: prefijo ? 'otroMunicipios' : 'municipios',
      dependiente: { campo: n('entidadId'), catalogo: 'municipios' },
    },
    {
      nombre: n('colonia'),
      etiqueta: 'Colonia / Localidad: *',
      tipo: 'texto',
      requerido: true,
      maxLength: 255,
      placeholder: 'Colonia Ejemplo',
    },
    {
      nombre: n('codigoPostal'),
      etiqueta: 'Código postal: *',
      tipo: 'texto',
      requerido: true,
      maxLength: 5,
      patron: CODIGO_POSTAL,
      mensajePatron: 'Ingresa el código postal a 5 dígitos.',
      mayusculas: false,
      placeholder: '00000',
    },
  ];
}

export const EMPLEO: ConfigSeccion = {
  clave: 'empleo',
  titulo: 'Datos del empleo, cargo o comisión',
  // El viejo titulaba "...que inicia" (inicial y reingreso), sin sufijo (modificación) y
  // "...que concluye" (conclusión).
  subtituloPorTipo: {
    1: 'Que inicia',
    2: 'Que inicia',
    4: 'Que concluye',
    5: 'Que concluye',
  },
  instrucciones:
    'Para la declaración de inicio, reportar los datos del empleo, cargo o comisión que inicia. Para la declaración de modificación, deberá reportar el empleo, cargo o comisión actual. Para la declaración de conclusión, reportar los datos del empleo, cargo o comisión que concluye.',
  ayuda: [
    'Para la declaración de inicio, reportar los datos del empleo, cargo o comisión que inicia. Para la declaración de modificación, deberá reportar el empleo, cargo o comisión actual. Para la declaración de conclusión, reportar los datos del empleo, cargo o comisión que concluye.',
    [
      'Nivel / Orden de gobierno. Seleccionar el orden de gobierno en el que se encuentra: Federal, Estatal o Municipal/Alcaldía.',
      'Nombre del ente público. Señalar el ente público al cual se encuentra adscrita la plaza.',
      '¿Está contratado por honorarios? Indicar sí o no.',
      'Especifique función principal. Señalar cuál es la función o actividad principal que desempeña en su empleo, cargo o comisión.',
      'Teléfono de oficina y extensión (si aplica). Registrar el número telefónico de su lugar de trabajo laboral y extensión según corresponda.',
      'Domicilio del empleo, cargo o comisión.',
      [
        'En caso de seleccionar México, proporcionar los siguientes datos: calle, número exterior, número interior (si aplica), localidad o colonia, municipio o alcaldía, entidad federativa y código postal.',
        'En caso de seleccionar extranjero, proporcionar los siguientes datos: calle, número exterior, número interior (si aplica), ciudad/localidad, estado o provincia, país y código postal.',
      ],
    ],
    'Aclaraciones/observaciones. En este espacio el declarante podrá realizar las aclaraciones u observaciones que considere pertinentes respecto de alguno o algunos de los incisos de este apartado.',
    '¿Cuenta con otro empleo cargo o comisión en el servicio público distinto al declarado? Este rubro solo se encuentra en la declaración de modificación y deberá contestar sí o no.',
  ],
  campos: [],
  grupos: [
    {
      titulo: 'Datos del empleo, cargo o comisión',
      campos: [
        // Solo lectura: salen del padrón de servidores públicos y de la declaración.
        {
          nombre: 'nivelGobierno',
          etiqueta: 'Nivel / Orden de gobierno:',
          tipo: 'texto',
          fijo: 'nivelGobierno',
        },
        {
          nombre: 'ambitoPublico',
          etiqueta: 'Ámbito público:',
          tipo: 'texto',
          fijo: 'ambitoPublico',
        },
        {
          nombre: 'entePublico',
          etiqueta: 'Nombre del ente público:',
          tipo: 'texto',
          fijo: 'entePublico',
        },
        {
          nombre: 'areaAdscripcion',
          etiqueta: 'Área de adscripción:',
          tipo: 'texto',
          fijo: 'areaAdscripcion',
        },
        {
          nombre: 'empleoCargo',
          etiqueta: 'Empleo, cargo o comisión:',
          tipo: 'texto',
          fijo: 'empleoCargo',
        },
        {
          nombre: 'honorarios',
          etiqueta: '¿Está contratado por honorarios?',
          tipo: 'texto',
          fijo: 'honorarios',
          ocultoEnTipos: [4],
        },
        {
          nombre: 'honorariosConclusion',
          etiqueta: '¿Estaba contratado por honorarios?',
          tipo: 'texto',
          fijo: 'honorarios',
          soloEnTipos: [4],
        },
        {
          nombre: 'nivelEmpleo',
          etiqueta: 'Nivel del empleo, cargo o comisión:',
          tipo: 'texto',
          fijo: 'nivelEmpleo',
        },
        {
          nombre: 'fechaMovimiento',
          etiqueta: 'Fecha de movimiento:',
          tipo: 'texto',
          fijo: 'fechaMovimiento',
        },
      ],
    },
    {
      titulo: 'Función y contacto',
      campos: [
        {
          nombre: 'funcionPrincipal',
          etiqueta: 'Especifique función principal: *',
          tipo: 'textarea',
          requerido: true,
          maxLength: 1000,
          ancho: 'completo',
          placeholder: 'Elaborar y pagar la nómina',
        },
        {
          nombre: 'telefonoOficina',
          etiqueta: 'Teléfono de oficina y extensión: *',
          tipo: 'telefono',
          requerido: true,
          maxLength: 10,
          patron: TELEFONO,
          mensajePatron: 'Ingresa el número a 10 dígitos.',
          placeholder: '7221234567',
        },
        {
          nombre: 'extension',
          etiqueta: 'Extensión:',
          tipo: 'texto',
          maxLength: 6,
          patron: EXTENSION,
          mensajePatron: 'La extensión debe tener de 1 a 6 dígitos.',
          mayusculas: false,
          placeholder: '1234',
        },
      ],
    },
    {
      titulo: 'Domicilio del empleo, cargo o comisión',
      campos: domicilio(''),
    },
    {
      titulo: 'Otro empleo, cargo o comisión',
      campos: [
        {
          // Solo fuera de la declaración inicial.
          nombre: 'respuestaId',
          etiqueta:
            '¿Cuenta con otro empleo, cargo o comisión en el servicio público distinto al declarado? *',
          tipo: 'select',
          requerido: true,
          catalogo: 'respuestas',
          ancho: 'completo',
          ocultoEnTipos: [1],
          privado: true,
        },
      ],
    },
    {
      titulo: 'Datos del otro empleo, cargo o comisión',
      // Otro empleo (respuesta SÍ): ámbito / sector fijo en público.
      visibleSi: { campo: 'respuestaId', valores: [1] },
      campos: [
        {
          nombre: 'otroNivelGobiernoId',
          etiqueta: 'Nivel / Orden de gobierno: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'nivelesGobierno',
        },
        {
          nombre: 'otroAmbitoPublicoId',
          etiqueta: 'Ámbito público: *',
          tipo: 'select',
          requerido: true,
          catalogo: 'ambitosPublicos',
        },
        {
          nombre: 'otroEntePublico',
          etiqueta: 'Nombre del ente público: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Dependencia Ejemplo',
        },
        {
          nombre: 'otroAreaAdscripcion',
          etiqueta: 'Área de adscripción: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Área Ejemplo',
        },
        {
          nombre: 'otroCargoComision',
          etiqueta: 'Empleo, cargo o comisión: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 255,
          placeholder: 'Jefe de departamento',
        },
        {
          nombre: 'otroHonorariosId',
          etiqueta: '¿Está contratado por honorarios? *',
          tipo: 'select',
          requerido: true,
          catalogo: 'respuestas',
        },
        {
          nombre: 'otroNivel',
          etiqueta: 'Nivel del empleo, cargo o comisión:',
          tipo: 'texto',
          maxLength: 255,
          placeholder: '25-8',
        },
        {
          nombre: 'otroFechaIngreso',
          etiqueta: 'Fecha de ingreso al puesto: *',
          tipo: 'fecha',
          requerido: true,
        },
        {
          nombre: 'otroFuncionPrincipal',
          etiqueta: 'Especifique función principal: *',
          tipo: 'textarea',
          requerido: true,
          maxLength: 1000,
          ancho: 'completo',
          placeholder: 'Elaborar y pagar la nómina',
        },
        {
          nombre: 'otroTelefonoOficina',
          etiqueta: 'Teléfono de oficina y extensión: *',
          tipo: 'telefono',
          requerido: true,
          maxLength: 10,
          patron: TELEFONO,
          mensajePatron: 'Ingresa el número a 10 dígitos.',
          placeholder: '7221234567',
        },
        {
          nombre: 'otroExtension',
          etiqueta: 'Extensión: *',
          tipo: 'texto',
          requerido: true,
          maxLength: 6,
          patron: EXTENSION,
          mensajePatron: 'La extensión debe tener de 1 a 6 dígitos.',
          mayusculas: false,
          placeholder: '1234',
        },
      ],
    },
    {
      titulo: 'Domicilio del otro empleo, cargo o comisión',
      visibleSi: { campo: 'respuestaId', valores: [1] },
      campos: domicilio('otro'),
    },
    {
      titulo: 'Aclaraciones u observaciones',
      campos: [
        {
          nombre: 'aclaraciones',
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
