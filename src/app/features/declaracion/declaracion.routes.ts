import { Routes } from '@angular/router';

// La fase 2 reemplaza este componente por el marco con el menú de secciones.
export const DECLARACION_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./declaracion').then((m) => m.Declaracion),
  },
];
