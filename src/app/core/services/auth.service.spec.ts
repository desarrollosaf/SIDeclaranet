import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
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
});
