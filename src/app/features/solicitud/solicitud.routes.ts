import { Routes } from '@angular/router';
import { guestGuard } from '../../core/guards/auth.guard';

export const SOLICITUD_ROUTES: Routes = [
  {
    path: '',
    canActivate: [guestGuard],
    loadComponent: () => import('./solicitud').then((m) => m.Solicitud),
  },
  {
    path: ':token',
    canActivate: [guestGuard],
    loadComponent: () => import('./solicitud-detalle').then((m) => m.SolicitudDetalle),
  },
];
