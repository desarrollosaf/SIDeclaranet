import { Routes } from '@angular/router';
import { DeclaracionMarco } from './marco/declaracion-marco';

// `enviar` (fase 4), `declaracion-fiscal` y `aclaraciones` (fase 5) se declaran antes de `:clave`.
export const DECLARACION_ROUTES: Routes = [
  {
    path: '',
    component: DeclaracionMarco,
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./resumen/resumen').then((m) => m.Resumen),
      },
      {
        path: ':clave',
        loadComponent: () => import('./seccion/seccion').then((m) => m.Seccion),
      },
    ],
  },
];
