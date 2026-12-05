import { DatosGeneralesDeclaracion } from './modelos/datos-generales-declaracion.model';
import { Domicilio } from './modelos/domicilio.model';
import { SeccionNinguno } from './modelos/seccion-ninguno.model';
import {
  Entidad,
  MotivoBaja,
  Municipio,
  Nacionalidad,
  Pais,
  RegimenMatrimonial,
  Respuesta,
  SituacionPersonal,
} from './modelos/catalogos.model';

// Modelos de la conexión 'declaranet' que usa el módulo de secciones.
export const MODELOS_SECCIONES = [
  DatosGeneralesDeclaracion,
  Domicilio,
  SeccionNinguno,
  SituacionPersonal,
  RegimenMatrimonial,
  Pais,
  Nacionalidad,
  Respuesta,
  Entidad,
  Municipio,
  MotivoBaja,
];
