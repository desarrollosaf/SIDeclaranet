import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface RespuestaOlvide {
  mensaje: string;
  /** Solo fuera de producción: el enlace del correo, para probar sin buzón. */
  enlaceDesarrollo?: string;
}

/** "Olvidé mi contraseña" (público) y "Cambiar contraseña" (con sesión). */
@Injectable({ providedIn: 'root' })
export class ContrasenaService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/auth/contrasena`;

  olvide(email: string): Observable<RespuestaOlvide> {
    return this.http.post<RespuestaOlvide>(`${this.url}/olvide`, { email });
  }

  verificar(token: string): Observable<{ email: string }> {
    return this.http.get<{ email: string }>(
      `${this.url}/restablecer/${encodeURIComponent(token)}`,
    );
  }

  restablecer(
    token: string,
    password: string,
    confirmarPassword: string,
  ): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.url}/restablecer`, {
      token,
      password,
      confirmarPassword,
    });
  }

  cambiar(
    actual: string,
    password: string,
    confirmarPassword: string,
  ): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(this.url, { actual, password, confirmarPassword });
  }
}
