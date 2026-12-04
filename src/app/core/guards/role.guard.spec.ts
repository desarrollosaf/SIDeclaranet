import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService, AuthUser } from '../services/auth.service';
import { roleGuard } from './role.guard';

describe('roleGuard', () => {
  const usuario = signal<AuthUser | null>(null);
  const arbolHome = {} as UrlTree;
  const router = { parseUrl: vi.fn().mockReturnValue(arbolHome) };

  const ejecutar = (seccion: Parameters<typeof roleGuard>[0]) =>
    TestBed.runInInjectionContext(() =>
      roleGuard(seccion)({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  beforeEach(() => {
    router.parseUrl.mockClear();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { currentUser: usuario } },
        { provide: Router, useValue: router },
      ],
    });
  });

  it('permite el paso si el rol tiene acceso a la sección', () => {
    usuario.set({ id: 1, nombre: 'Admin', email: 'a@a.com', roles: ['Administrador'] });
    expect(ejecutar('inicio')).toBe(true);
  });

  it('un declarante sin rol también pasa al inicio', () => {
    usuario.set({ id: 2, nombre: 'Declarante', email: 'd@a.com', roles: [] });
    expect(ejecutar('inicio')).toBe(true);
    expect(router.parseUrl).not.toHaveBeenCalled();
  });

  // La sesión la valida authGuard; los casos de rechazo por rol se agregan
  // cuando existan secciones administrativas.
});
