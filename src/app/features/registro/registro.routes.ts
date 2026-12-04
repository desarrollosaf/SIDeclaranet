import { Routes } from '@angular/router';
import { guestGuard } from '../../core/guards/auth.guard';

export const REGISTRO_ROUTES: Routes = [
  {
    path: '',
    canActivate: [guestGuard],
    loadComponent: () => import('./registro').then((m) => m.Registro),
  },
];
