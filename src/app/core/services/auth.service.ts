import { Injectable, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AuthUser {
  id: number;
  nombre: string;
  email: string;
  roles: string[];
}

interface LoginResponse {
  usuario: AuthUser;
  /** Vencimiento de la sesión (epoch en segundos). */
  vence: number;
}

// El token va en una cookie HttpOnly que la página no puede leer: aquí solo lo que se muestra.
const USER_KEY = 'declaranet_user';
const VENCE_KEY = 'declaranet_vence';
// Marca sin datos sensibles en una cookie de sesión: localStorage sobrevive al cierre del
// navegador y sin ella se creería que la sesión sigue abierta.
const MARCA = 'declaranet_abierta';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly currentUser = signal<AuthUser | null>(this.haySesion ? leerUsuario() : null);

  constructor() {
    // Token que dejaban las versiones anteriores.
    localStorage.removeItem('declaranet_token');
    // Restos de una sesión que terminó al cerrar el navegador.
    if (!hayMarca()) this.logout();
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(
        tap(({ usuario, vence }) => {
          localStorage.setItem(USER_KEY, JSON.stringify(usuario));
          this.guardarVence(vence);
          ponerMarca();
          this.currentUser.set(usuario);
        }),
      );
  }

  /** Limpia solo lo local (sesión vencida o rechazada por el API). */
  logout(): void {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(VENCE_KEY);
    quitarMarca();
    this.currentUser.set(null);
  }

  /**
   * «Cerrar sesión»: el API anula el token y borra la cookie. Lo local se limpia solo si
   * responde bien; si falla, la cookie sigue viva y no se aparenta que se cerró.
   */
  cerrarSesion(): Observable<void> {
    return this.http
      .post<void>(`${environment.apiUrl}/auth/cerrar-sesion`, {})
      .pipe(tap(() => this.logout()));
  }

  get haySesion(): boolean {
    return hayMarca() && leerUsuario() !== null && leerVence() !== null;
  }

  /** Anota el vencimiento que manda el API (sesión por inactividad). */
  guardarVence(vence: number): void {
    localStorage.setItem(VENCE_KEY, String(vence));
  }

  /** true si ya pasó el vencimiento de la sesión (2 h sin actividad por defecto). */
  get expirado(): boolean {
    const vence = leerVence();
    return vence !== null && vence * 1000 <= Date.now();
  }

  get isAuthenticated(): boolean {
    return this.haySesion && !this.expirado;
  }

  /** Renueva el plazo; el interceptor toma el vencimiento de la cabecera X-Sesion-Vence. */
  renovar(): Observable<void> {
    return this.http.post<void>(`${environment.apiUrl}/auth/renovar`, {});
  }
}

function escribirMarca(valor: string): void {
  const segura = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${MARCA}=${valor}; Path=/; SameSite=Strict${segura}`;
}

const ponerMarca = (): void => escribirMarca('1');
const quitarMarca = (): void => escribirMarca('; Max-Age=0');
const hayMarca = (): boolean => document.cookie.split('; ').includes(`${MARCA}=1`);

/** Usuario guardado; null si no hay o está dañado. */
function leerUsuario(): AuthUser | null {
  try {
    const usuario = JSON.parse(localStorage.getItem(USER_KEY) ?? 'null') as AuthUser | null;
    return Array.isArray(usuario?.roles) ? usuario : null;
  } catch {
    return null;
  }
}

function leerVence(): number | null {
  const vence = Number(localStorage.getItem(VENCE_KEY));
  return Number.isFinite(vence) && vence > 0 ? vence : null;
}
