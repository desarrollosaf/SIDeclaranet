import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { CABECERA_SESION_VENCE, MENSAJE_SIN_CONEXION, authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  const auth = { haySesion: true, expirado: false, logout: vi.fn(), guardarVence: vi.fn() };
  const router = { navigate: vi.fn() };
  const url = `${environment.apiUrl}/ejemplo`;

  beforeEach(() => {
    vi.clearAllMocks();
    auth.expirado = false;
    auth.haySesion = true;
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: router },
      ],
    });
  });

  const fallar = (status: number, solicitudes = 1) => {
    const http = TestBed.inject(HttpClient);
    const controlador = TestBed.inject(HttpTestingController);
    for (let i = 0; i < solicitudes; i++) http.get(url).subscribe({ error: () => undefined });
    for (const r of controlador.match(url)) {
      r.error(new ProgressEvent('error'), { status, statusText: 'x' });
    }
  };

  it('muestra un aviso global solo para errores de red (status 0) y sin duplicarlo', () => {
    fallar(0, 3);
    const toasts = TestBed.inject(ToastService).toasts();
    expect(toasts.length).toBe(1);
    expect(toasts[0].mensaje).toBe(MENSAJE_SIN_CONEXION);
    expect(toasts[0].tipo).toBe('error');
  });

  it('no avisa en errores 4xx/5xx (lo hace cada componente)', () => {
    fallar(500);
    expect(TestBed.inject(ToastService).toasts().length).toBe(0);
  });

  it('en 401 cierra sesión y manda al login', () => {
    fallar(401);
    expect(auth.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], { queryParams: { motivo: 'sesion' } });
  });

  it('en 401 con el token vencido avisa que fue por inactividad', () => {
    auth.expirado = true;
    fallar(401);
    expect(router.navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { motivo: 'inactividad' },
    });
  });

  const responder = (ruta: string, opciones: { status?: number; statusText?: string } = {}) => {
    const controlador = TestBed.inject(HttpTestingController);
    TestBed.inject(HttpClient)
      .post(ruta, {})
      .subscribe({ error: () => undefined });
    const peticion = controlador.expectOne(ruta);
    peticion.flush({}, { headers: { [CABECERA_SESION_VENCE]: '123' }, ...opciones });
    return peticion.request;
  };

  it('manda X-Declaranet y ya no Authorization', () => {
    const enviada = responder(url);
    expect(enviada.headers.get('X-Declaranet')).toBe('1');
    expect(enviada.headers.has('Authorization')).toBe(false);
  });

  it.each([200, 400])('anota el vencimiento que manda el API (%i)', (status) => {
    responder(url, { status, statusText: 'x' });
    expect(auth.guardarVence).toHaveBeenCalledWith(123);
  });

  it('sin sesión abierta no anota el vencimiento', () => {
    auth.haySesion = false;
    responder(url);
    expect(auth.guardarVence).not.toHaveBeenCalled();
  });

  it('en la respuesta de cerrar-sesion ignora el vencimiento', () => {
    responder(`${environment.apiUrl}/auth/cerrar-sesion`);
    expect(auth.guardarVence).not.toHaveBeenCalled();
  });

  it('un 401 de cerrar-sesion no redirige ni cierra la sesión actual', () => {
    const cierre = `${environment.apiUrl}/auth/cerrar-sesion`;
    const controlador = TestBed.inject(HttpTestingController);
    TestBed.inject(HttpClient)
      .post(cierre, {})
      .subscribe({ error: () => undefined });
    controlador.expectOne(cierre).flush(null, { status: 401, statusText: 'x' });
    expect(auth.logout).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(TestBed.inject(ToastService).toasts().length).toBe(0);
  });
});
