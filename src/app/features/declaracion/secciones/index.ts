import { DATOS_GENERALES } from './datos-generales';
import { DOMICILIO } from './domicilio';
import { ConfigSeccion } from './tipos';

/** Configuración por clave de sección; las que no estén aquí muestran «disponible pronto». */
export const CONFIG_SECCIONES: Record<string, ConfigSeccion> = {
  [DATOS_GENERALES.clave]: DATOS_GENERALES,
  [DOMICILIO.clave]: DOMICILIO,
};

export {
  AVISO_NO_PUBLICO,
  SUBTITULO_PATRIMONIAL,
  condiciones,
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
