import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadChildren: () => import('./features/login/login.routes').then((m) => m.LOGIN_ROUTES),
  },
  {
    path: 'registro',
    loadChildren: () =>
      import('./features/registro/registro.routes').then((m) => m.REGISTRO_ROUTES),
  },
  {
    path: 'solicitud',
    loadChildren: () =>
      import('./features/solicitud/solicitud.routes').then((m) => m.SOLICITUD_ROUTES),
  },
  {
    path: 'recuperar-contrasena',
    loadChildren: () =>
      import('./features/contrasena/contrasena.routes').then((m) => m.RECUPERAR_CONTRASENA_ROUTES),
  },
  {
    path: 'restablecer-contrasena',
    loadChildren: () =>
      import('./features/contrasena/contrasena.routes').then(
        (m) => m.RESTABLECER_CONTRASENA_ROUTES,
      ),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      {
        path: 'home',
        loadChildren: () => import('./features/home/home.routes').then((m) => m.HOME_ROUTES),
      },
      {
        path: 'intereses',
        loadChildren: () =>
          import('./features/intereses/intereses.routes').then((m) => m.INTERESES_ROUTES),
      },
      {
        path: 'declaraciones/:id',
        loadChildren: () =>
          import('./features/declaracion/declaracion.routes').then((m) => m.DECLARACION_ROUTES),
      },
      {
        path: 'cambiar-contrasena',
        loadChildren: () =>
          import('./features/contrasena/contrasena.routes').then(
            (m) => m.CAMBIAR_CONTRASENA_ROUTES,
          ),
      },
    ],
  },
  {
    path: '**',
    loadComponent: () =>
      import('./features/no-encontrada/no-encontrada').then((m) => m.NoEncontrada),
  },
];
