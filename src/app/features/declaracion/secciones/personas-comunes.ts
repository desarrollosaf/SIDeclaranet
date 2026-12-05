import { CampoSeccion, CondicionVisible, GrupoCampos } from './tipos';

// Piezas compartidas por pareja, dependientes y préstamo o comodato (domicilio nacional o
// extranjero, nombres de persona y marca de datos no públicos).

export const PATRON_NOMBRE = "^[A-Za-zÀ-ÖØ-öø-ÿĀ-ž ,.'-]{2,48}$";
export const MENSAJE_NOMBRE = 'Captura solo letras (de 2 a 48 caracteres).';
export const PATRON_RFC_FISICA = '^[A-Za-z&Ññ]{4}[0-9]{6}[A-Za-z0-9]{0,3}$';
export const MENSAJE_RFC_FISICA = 'Captura el RFC a 10 o 13 caracteres (p. ej. XAXX010101XXX).';
export const PATRON_CURP =
  '^[A-Za-z]{4}[0-9]{2}(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])[HMhm](AS|BC|BS|CC|CL|CM|CS|CH|DF|DG|GT|GR|HG|JC|MC|MN|MS|NT|NL|OC|PL|QT|QR|SP|SL|SR|TC|TS|TL|VZ|YN|ZS|NE|as|bc|bs|cc|cl|cm|cs|ch|df|dg|gt|gr|hg|jc|mc|mn|ms|nt|nl|oc|pl|qt|qr|sp|sl|sr|tc|ts|tl|vz|yn|zs|ne)[A-Za-z]{3}[0-9A-Za-z][0-9]$';
export const MENSAJE_CURP = 'La CURP debe tener 18 caracteres válidos.';

/** Marca como dato no público (resaltado) todos los campos dados. */
export function privados(campos: CampoSeccion[]): CampoSeccion[] {
  return campos.map((c) => (c.tipo === 'seccionTitulo' ? c : { ...c, privado: true }));
}

/**
 * Los dos domicilios de una persona (México y extranjero). `base` son las condiciones que
 * activan el domicilio (p. ej. no habita con el declarante) y `campoLugar` el campo que
 * distingue México (1) de extranjero (2).
 */
export function gruposDomicilio(
  titulo: string,
  base: CondicionVisible[],
  campoLugar: string,
  privado: boolean,
): GrupoCampos[] {
  const marca = <T extends CampoSeccion>(c: T): T => (privado ? { ...c, privado: true } : c);
  return [
    {
      titulo,
      visibleSi: [...base, { campo: campoLugar, valores: [1] }],
      campos: [
        {
          nombre: 'calle',
          etiqueta: 'Calle: *',
          tipo: 'texto' as const,
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. AV. INDEPENDENCIA',
        },
        {
          nombre: 'numExt',
          etiqueta: 'Número exterior: *',
          tipo: 'texto' as const,
          requerido: true,
          maxLength: 8,
          patron: '^[A-Za-z0-9-]{1,8}$',
          mensajePatron: 'Máximo 8 letras, números o guiones.',
          placeholder: 'P. EJ. 102',
        },
        {
          nombre: 'numInt',
          etiqueta: 'Número interior / Piso:',
          tipo: 'texto' as const,
          maxLength: 8,
          patron: '^[A-Za-z0-9-]{1,8}$',
          mensajePatron: 'Máximo 8 letras, números o guiones.',
          placeholder: 'P. EJ. 5',
        },
        {
          nombre: 'colonia',
          etiqueta: 'Colonia / Localidad: *',
          tipo: 'texto' as const,
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. CENTRO',
        },
        {
          nombre: 'entidadId',
          etiqueta: 'Entidad federativa: *',
          tipo: 'select' as const,
          requerido: true,
          catalogo: 'entidades',
        },
        {
          nombre: 'municipioId',
          etiqueta: 'Municipio / Alcaldía: *',
          tipo: 'select' as const,
          requerido: true,
          catalogo: 'municipios',
          dependiente: { campo: 'entidadId', catalogo: 'municipios' },
        },
        {
          nombre: 'codigoPostal',
          etiqueta: 'Código postal: *',
          tipo: 'texto' as const,
          requerido: true,
          maxLength: 5,
          patron: '^[0-9]{5}$',
          mensajePatron: 'Captura el código postal a 5 dígitos.',
          placeholder: 'P. EJ. 50000',
        },
      ].map(marca),
    },
    {
      titulo,
      visibleSi: [...base, { campo: campoLugar, valores: [2] }],
      campos: [
        {
          nombre: 'extCalle',
          etiqueta: 'Calle: *',
          tipo: 'texto' as const,
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. MAIN STREET',
        },
        {
          nombre: 'extNumExt',
          etiqueta: 'Número exterior: *',
          tipo: 'texto' as const,
          requerido: true,
          maxLength: 8,
          patron: '^[A-Za-z0-9-]{1,8}$',
          mensajePatron: 'Máximo 8 letras, números o guiones.',
          placeholder: 'P. EJ. 102',
        },
        {
          nombre: 'extNumInt',
          etiqueta: 'Número interior / Piso:',
          tipo: 'texto' as const,
          maxLength: 8,
          patron: '^[A-Za-z0-9-]{1,8}$',
          mensajePatron: 'Máximo 8 letras, números o guiones.',
          placeholder: 'P. EJ. 5',
        },
        {
          nombre: 'extPais',
          etiqueta: 'País: *',
          tipo: 'texto' as const,
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. ESTADOS UNIDOS',
        },
        {
          nombre: 'extEstado',
          etiqueta: 'Estado / Provincia: *',
          tipo: 'texto' as const,
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. TEXAS',
        },
        {
          nombre: 'extCiudad',
          etiqueta: 'Ciudad / Localidad: *',
          tipo: 'texto' as const,
          requerido: true,
          maxLength: 255,
          placeholder: 'P. EJ. AUSTIN',
        },
        {
          nombre: 'extCodigoPostal',
          etiqueta: 'Código postal: *',
          tipo: 'texto' as const,
          requerido: true,
          maxLength: 5,
          patron: '^[A-Za-z0-9]{5}$',
          mensajePatron: 'Captura el código postal a 5 caracteres.',
          placeholder: 'P. EJ. 73301',
        },
      ].map(marca),
    },
  ];
}
