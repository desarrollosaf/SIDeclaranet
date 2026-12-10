import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

/** Lo único que el guard necesita de la sección (sin importar la clase, para no romper el lazy load). */
export interface ConCambiosSinGuardar {
  confirmarDescarte(): boolean | Promise<boolean>;
}

/**
 * Pregunta antes de salir de una sección con lo capturado sin guardar. Sin sesión deja pasar:
 * el cierre de sesión y el 401 navegan a /login ya sin token, y no hay nada que conservar.
 */
export const cambiosSinGuardarGuard: CanDeactivateFn<ConCambiosSinGuardar> = (componente) => {
  if (!inject(AuthService).isAuthenticated) return true;
  return componente.confirmarDescarte();
};
