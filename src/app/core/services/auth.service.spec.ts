import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

describe('AuthService (sesión en cookie)', () => {
  const ahora = () => Math.floor(Date.now() / 1000);
  const usuario = { id: 1, nombre: 'Ana', email: 'a@b.com', roles: [] };
  const cierre = `${environment.apiUrl}/auth/cerrar-sesion`;

  const marcar = () => (document.cookie = 'declaranet_abierta=1; Path=/');
  const desmarcar = () => (document.cookie = 'declaranet_abierta=; Path=/; Max-Age=0');
  const marcada = () => document.cookie.includes('declaranet_abierta=1');
  const sembrar = (vence: number | string, datos = JSON.stringify(usuario)) => {
    marcar();
    localStorage.setItem('declaranet_user', datos);
    localStorage.setItem('declaranet_vence', String(vence));
  };
  const crear = () => TestBed.inject(AuthService);
  const http = () => TestBed.inject(HttpTestingController);

  beforeEach(() => {
    localStorage.clear();
    desmarcar();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => {
    localStorage.clear();
    desmarcar();
  });

  it('al arrancar borra el token que se guardaba antes', () => {
    localStorage.setItem('declaranet_token', 'viejo');
    crear();
    expect(localStorage.getItem('declaranet_token')).toBeNull();
  });

  it('login guarda solo usuario y vencimiento', () => {
    const servicio = crear();
    servicio.login('a@b.com', 'x').subscribe();
    const vence = ahora() + 600;
    http().expectOne(`${environment.apiUrl}/auth/login`).flush({ usuario, vence });
    expect(Object.keys(localStorage).sort()).toEqual(['declaranet_user', 'declaranet_vence']);
    expect(servicio.isAuthenticated).toBe(true);
    expect(servicio.currentUser()).toEqual(usuario);
  });

  it('login pone la marca y logout la borra', () => {
    const servicio = crear();
    expect(marcada()).toBe(false);
    servicio.login('a@b.com', 'x').subscribe();
    http()
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({ usuario, vence: ahora() + 600 });
    expect(marcada()).toBe(true);
    servicio.logout();
    expect(marcada()).toBe(false);
    expect(servicio.haySesion).toBe(false);
  });

  it('sin la marca (se cerró el navegador) no hay sesión y limpia lo local', () => {
    sembrar(ahora() + 600);
    desmarcar();
    const servicio = crear();
    expect(servicio.haySesion).toBe(false);
    expect(servicio.currentUser()).toBeNull();
    expect(Object.keys(localStorage)).toEqual([]);
  });

  it('con la marca (otra pestaña o recarga) conserva la sesión', () => {
    sembrar(ahora() + 600);
    const servicio = crear();
    expect(servicio.isAuthenticated).toBe(true);
    expect(servicio.currentUser()).toEqual(usuario);
  });

  it('con la sesión vencida ya no está autenticado', () => {
    sembrar(ahora() - 1);
    const servicio = crear();
    expect(servicio.haySesion).toBe(true);
    expect(servicio.expirado).toBe(true);
    expect(servicio.isAuthenticated).toBe(false);
  });

  it('sin nada guardado no está autenticado ni expirado', () => {
    const servicio = crear();
    expect(servicio.haySesion).toBe(false);
    expect(servicio.expirado).toBe(false);
    expect(servicio.isAuthenticated).toBe(false);
  });

  it.each([
    ['{mal', '9999999999'],
    ['null', '9999999999'],
    ['{"id":1}', '9999999999'],
    [JSON.stringify(usuario), 'basura'],
  ])('con localStorage dañado (%s, %s) no hay sesión', (datos, vence) => {
    sembrar(vence, datos);
    const servicio = crear();
    expect(servicio.haySesion).toBe(false);
    expect(servicio.isAuthenticated).toBe(false);
    expect(servicio.currentUser()).toBeNull();
  });

  it('cerrarSesion limpia lo local solo cuando el API responde bien', () => {
    sembrar(ahora() + 600);
    const servicio = crear();
    servicio.cerrarSesion().subscribe();
    expect(servicio.haySesion).toBe(true);
    http().expectOne(cierre).flush(null, { status: 204, statusText: 'x' });
    expect(servicio.haySesion).toBe(false);
    expect(servicio.currentUser()).toBeNull();
  });

  it('si cerrarSesion falla la sesión se conserva', () => {
    sembrar(ahora() + 600);
    const servicio = crear();
    servicio.cerrarSesion().subscribe({ error: () => undefined });
    http().expectOne(cierre).flush(null, { status: 500, statusText: 'x' });
    expect(servicio.isAuthenticated).toBe(true);
    expect(servicio.currentUser()).toEqual(usuario);
  });
});
