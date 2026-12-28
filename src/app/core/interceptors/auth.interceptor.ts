import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { esErrorDeRed } from '../../shared/utils/descarga';
import { environment } from '../../../environments/environment';

export const MENSAJE_SIN_CONEXION =
  'Sin conexión con el servidor. Revisa tu red e intenta de nuevo.';

// Cabecera con la que el API devuelve el token renovado (sesión por inactividad).
export const CABECERA_TOKEN_RENOVADO = 'X-Token-Renovado';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const authService = inject(AuthService);
  const router = inject(Router);
  const toastService = inject(ToastService);
  const token = authService.token;

  const esCierre = req.url === `${environment.apiUrl}/auth/cerrar-sesion`;
  const solicitud = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(solicitud).pipe(
    tap((evento) => {
      // El token que traiga el cierre no debe revivir la sesión ni pisar la de otra cuenta.
      if (!(evento instanceof HttpResponse) || esCierre) return;
      const renovado = evento.headers.get(CABECERA_TOKEN_RENOVADO);
      // Solo si la sesión sigue abierta (no revivir una sesión cerrada mientras viajaba).
      if (renovado && authService.token) authService.guardarToken(renovado);
    }),
    catchError((error: unknown) => {
      const esLogin = req.url === `${environment.apiUrl}/auth/login`;

      if (error instanceof HttpErrorResponse && error.status === 401 && !esLogin && !esCierre) {
        const motivo = authService.expirado ? 'inactividad' : 'sesion';
        authService.logout();
        void router.navigate(['/login'], { queryParams: { motivo } });
      }

      // Aviso global único para fallas de red; los componentes omiten su toast con status 0.
      if (
        esErrorDeRed(error) &&
        !toastService.toasts().some((t) => t.mensaje === MENSAJE_SIN_CONEXION)
      ) {
        toastService.error(MENSAJE_SIN_CONEXION);
      }

      return throwError(() => error);
    }),
  );
};
