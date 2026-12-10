import { DATOS_GENERALES } from './datos-generales';
import { DOMICILIO } from './domicilio';
import { ConfigSeccion } from './tipos';
import { SECCIONES_PATRIMONIAL } from './bloque-patrimonial';
import { SECCIONES_PERSONAS } from './bloque-personas';
import { SECCIONES_BIENES } from './bloque-bienes';
import { SECCIONES_INTERESES_A } from './bloque-intereses-a';
import { SECCIONES_INTERESES_B } from './bloque-intereses-b';

/** Configuración por clave de sección; las que no estén aquí muestran «disponible pronto». */
export const CONFIG_SECCIONES: Record<string, ConfigSeccion> = {
  [DATOS_GENERALES.clave]: DATOS_GENERALES,
  [DOMICILIO.clave]: DOMICILIO,
  ...Object.fromEntries(
    [
      ...SECCIONES_PATRIMONIAL,
      ...SECCIONES_PERSONAS,
      ...SECCIONES_BIENES,
      ...SECCIONES_INTERESES_A,
      ...SECCIONES_INTERESES_B,
    ].map((c) => [c.clave, c]),
  ),
};

export {
  AVISO_CORTO,
  AVISO_NO_PUBLICO,
  SUBTITULO_PATRIMONIAL,
  condiciones,
  cumpleCondicion,
  esPrivado,
  etiquetaDeCampo,
  textoPorTipo,
  todosLosCampos,
} from './tipos';
export type {
  CampoSeccion,
  ColumnaSeccion,
  CondicionVisible,
  ConfigSeccion,
  GrupoCampos,
  OpcionFija,
  SubListaSeccion,
  TipoCampo,
} from './tipos';
