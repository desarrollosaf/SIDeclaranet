import { Routes } from '@angular/router';
import { DeclaracionMarco } from './marco/declaracion-marco';
import { cambiosSinGuardarGuard } from './seccion/cambios-sin-guardar.guard';

// Las rutas fijas (enviar, declaracion-fiscal, aclaraciones) van antes del hijo genérico `:clave`.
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
        path: 'enviar',
        loadChildren: () => import('./enviar/enviar.routes').then((m) => m.ENVIAR_ROUTES),
      },
      {
        path: 'declaracion-fiscal',
        loadComponent: () => import('./fiscal/fiscal').then((m) => m.Fiscal),
      },
      {
        path: 'aclaraciones',
        loadComponent: () => import('./aclaraciones/aclaraciones').then((m) => m.Aclaraciones),
      },
      {
        path: ':clave',
        canDeactivate: [cambiosSinGuardarGuard],
        loadComponent: () => import('./seccion/seccion').then((m) => m.Seccion),
      },
    ],
  },
];
