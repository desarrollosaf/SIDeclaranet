import { Declaracion } from './declaracion.model';
import { EstatusDeclaracion } from './estatus-declaracion.model';
import { SolicitudDeclaracionReporte } from './solicitud-declaracion-reporte.model';
import { TipoMovimiento } from './tipo-movimiento.model';
import { ModelHasRole } from './model-has-role.model';
import { Rol } from './rol.model';
import { ServidorPublico } from './servidor-publico.model';
import { TipoDependencia } from './tipo-dependencia.model';
import { TipoDepartamento } from './tipo-departamento.model';
import { TipoDireccion } from './tipo-direccion.model';
import { User } from './user.model';

// Modelos de la conexión principal (cddiputados), de solo lectura salvo el alta de
// users y la marca de registro en servidores_publicos (ver módulo registro).
// Las asociaciones entre modelos exigen que todos se registren en la misma conexión.
export const MODELOS_ACCESO = [User, ServidorPublico, Rol, ModelHasRole];

// Catálogos de adscripción que usa el registro de usuarios.
export const MODELOS_CATALOGO = [
  TipoDependencia,
  TipoDireccion,
  TipoDepartamento,
];

// Modelos de la conexión 'declaranet' (base declaranet-v2) que usa la solicitud de declaración.
export const MODELOS_DECLARANET = [
  Declaracion,
  TipoMovimiento,
  EstatusDeclaracion,
  SolicitudDeclaracionReporte,
];

// Modelos de la conexión 'declaranet' del restablecimiento de contraseña.
export { MODELOS_CONTRASENA } from '../../contrasena/contrasena.modelos';
export { MODELOS_SECCIONES } from '../../secciones/modelos';
