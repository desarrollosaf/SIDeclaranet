import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface RespuestaSolicitud {
  mensaje: string;
  /** Solo fuera de producción: el correo es simulado y el enlace se entrega aquí. */
  enlaceDesarrollo?: string;
}

export interface DetalleSolicitud {
  declaracionId: number;
  fechaDeclaracion: string | null;
  tipoMovimiento: string | number | null;
  nombre: string;
}

/** Llamadas públicas (sin sesión) de la solicitud de declaración. */
@Injectable({ providedIn: 'root' })
export class SolicitudService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/solicitud`;

  solicitar(email: string): Observable<RespuestaSolicitud> {
    return this.http.post<RespuestaSolicitud>(this.url, { email });
  }

  /** PDF de la declaración del enlace. */
  pdf(token: string): Observable<Blob> {
    return this.http.get(`${this.url}/${encodeURIComponent(token)}/pdf`, {
      responseType: 'blob',
    });
  }

  detalle(token: string): Observable<DetalleSolicitud> {
    return this.http.get<DetalleSolicitud>(`${this.url}/${encodeURIComponent(token)}`);
  }
}
