import { Routes } from '@angular/router';
import { guestGuard } from '../../core/guards/auth.guard';

/** Públicas: /recuperar-contrasena y /restablecer-contrasena/:token. */
export const RECUPERAR_CONTRASENA_ROUTES: Routes = [
  {
    path: '',
    canActivate: [guestGuard],
    loadComponent: () => import('./olvide').then((m) => m.Olvide),
  },
];

export const RESTABLECER_CONTRASENA_ROUTES: Routes = [
  {
    path: ':token',
    canActivate: [guestGuard],
    loadComponent: () => import('./restablecer').then((m) => m.Restablecer),
  },
  { path: '', pathMatch: 'full', redirectTo: '/recuperar-contrasena' },
];

/** Dentro del shell (con sesión): /cambiar-contrasena. */
export const CAMBIAR_CONTRASENA_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./cambiar').then((m) => m.CambiarContrasena),
  },
];
