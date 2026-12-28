import {
  HttpErrorResponse,
  HttpHeaders,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { esErrorDeRed } from '../../shared/utils/descarga';
import { environment } from '../../../environments/environment';

export const MENSAJE_SIN_CONEXION =
  'Sin conexión con el servidor. Revisa tu red e intenta de nuevo.';

// Cabecera propia que el API exige (CSRF): otro sitio no puede mandarla junto con la cookie.
export const CABECERA_PROPIA = 'X-Declaranet';
// Cabecera con el nuevo vencimiento de la sesión (sesión por inactividad).
export const CABECERA_SESION_VENCE = 'X-Sesion-Vence';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const authService = inject(AuthService);
  const router = inject(Router);
  const toastService = inject(ToastService);
  const esCierre = req.url === `${environment.apiUrl}/auth/cerrar-sesion`;
  const solicitud = req.clone({ setHeaders: { [CABECERA_PROPIA]: '1' } });
  // Solo si la sesión sigue abierta (no revivir una sesión cerrada mientras viajaba).
  const anotarVence = (headers: HttpHeaders): void => {
    const vence = Number(headers.get(CABECERA_SESION_VENCE));
    if (vence > 0 && !esCierre && authService.haySesion) authService.guardarVence(vence);
  };

  return next(solicitud).pipe(
    tap((evento) => {
      if (evento instanceof HttpResponse) anotarVence(evento.headers);
    }),
    catchError((error: unknown) => {
      const esLogin = req.url === `${environment.apiUrl}/auth/login`;

      // Un 400 o 404 también puede traer la cookie ya renovada.
      if (error instanceof HttpErrorResponse && error.status !== 401) anotarVence(error.headers);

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
