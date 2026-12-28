import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

const tokenCon = (exp: number) => `x.${btoa(JSON.stringify({ sub: 1, exp })).replace(/=+$/, '')}.y`;

describe('AuthService (sesión por inactividad)', () => {
  let servicio: AuthService;
  const ahora = () => Math.floor(Date.now() / 1000);

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(AuthService);
  });

  afterEach(() => localStorage.clear());

  it('con token vigente está autenticado', () => {
    servicio.guardarToken(tokenCon(ahora() + 600));
    expect(servicio.expirado).toBe(false);
    expect(servicio.isAuthenticated).toBe(true);
  });

  it('con token vencido ya no está autenticado', () => {
    servicio.guardarToken(tokenCon(ahora() - 1));
    expect(servicio.expirado).toBe(true);
    expect(servicio.isAuthenticated).toBe(false);
  });

  it('sin token no está autenticado ni expirado', () => {
    expect(servicio.expirado).toBe(false);
    expect(servicio.isAuthenticated).toBe(false);
  });

  it('cerrarSesion avisa al API con el token y sale sin esperar la respuesta', () => {
    servicio.guardarToken('abc');
    servicio.cerrarSesion();
    expect(servicio.token).toBeNull();
    const peticion = TestBed.inject(HttpTestingController).expectOne(
      `${environment.apiUrl}/auth/cerrar-sesion`,
    );
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.headers.get('Authorization')).toBe('Bearer abc');
    peticion.flush(null, { status: 401, statusText: 'x' });
    expect(servicio.currentUser()).toBeNull();
  });

  it('cerrarSesion sin token no llama al API', () => {
    servicio.cerrarSesion();
    TestBed.inject(HttpTestingController).expectNone(`${environment.apiUrl}/auth/cerrar-sesion`);
  });
});
