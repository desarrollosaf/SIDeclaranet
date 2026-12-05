import { ADEUDOS } from './adeudos';
import { DEPENDIENTES } from './dependientes';
import { PAREJA } from './pareja';
import { PRESTAMO_COMODATO } from './prestamo-comodato';
import { ConfigSeccion } from './tipos';

export const SECCIONES_PERSONAS: ConfigSeccion[] = [
  PAREJA,
  DEPENDIENTES,
  ADEUDOS,
  PRESTAMO_COMODATO,
];
