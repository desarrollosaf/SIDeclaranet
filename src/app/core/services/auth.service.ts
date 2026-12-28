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
  token: string;
  usuario: AuthUser;
}

const TOKEN_KEY = 'declaranet_token';
const USER_KEY = 'declaranet_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly currentUser = signal<AuthUser | null>(this.readStoredUser());

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(
        tap(({ token, usuario }) => {
          localStorage.setItem(TOKEN_KEY, token);
          localStorage.setItem(USER_KEY, JSON.stringify(usuario));
          this.currentUser.set(usuario);
        }),
      );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.currentUser.set(null);
  }

  /** «Cerrar sesión»: anula el token en el API y sale sin esperar la respuesta. */
  cerrarSesion(): void {
    const token = this.token;
    if (token) {
      this.http
        .post<void>(
          `${environment.apiUrl}/auth/cerrar-sesion`,
          {},
          { headers: { Authorization: `Bearer ${token}` } },
        )
        .subscribe({ error: () => undefined });
    }
    this.logout();
  }

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  /** Reemplaza el token por el renovado que manda el API (sesión por inactividad). */
  guardarToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  }

  /** true si hay token y ya pasó su vencimiento (2 h sin actividad por defecto). */
  get expirado(): boolean {
    const exp = leerExp(this.token);
    return exp !== null && exp * 1000 <= Date.now();
  }

  get isAuthenticated(): boolean {
    return !!this.token && !this.expirado;
  }

  /** Pide un token nuevo; el interceptor lo toma de la cabecera X-Token-Renovado. */
  renovar(): Observable<void> {
    return this.http.post<void>(`${environment.apiUrl}/auth/renovar`, {});
  }

  private readStoredUser(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  }
}

/** Lee el vencimiento (exp, en segundos) del token sin validarlo; null si no se puede. */
function leerExp(token: string | null): number | null {
  const parte = token?.split('.')[1];
  if (!parte) return null;
  try {
    const json = atob(parte.replace(/-/g, '+').replace(/_/g, '/'));
    const exp = (JSON.parse(json) as { exp?: unknown }).exp;
    return typeof exp === 'number' ? exp : null;
  } catch {
    return null;
  }
}
