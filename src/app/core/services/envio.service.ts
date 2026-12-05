import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface FaltanteEnvio {
  clave: string;
  nombre: string;
}

export interface EstadoEnvio {
  enviada: boolean;
  fechaEnvio: string | null;
  horaEnvio: string | null;
  faltantes: FaltanteEnvio[];
}

export interface RespuestaEnvio {
  mensaje: string;
  fechaEnvio: string;
  horaEnvio: string;
}

/** Envío de la declaración: el servidor valida las secciones y decide si se puede enviar. */
@Injectable({ providedIn: 'root' })
export class EnvioService {
  private readonly http = inject(HttpClient);

  private url(id: number): string {
    return `${environment.apiUrl}/declaraciones/${id}/enviar`;
  }

  estado(id: number): Observable<EstadoEnvio> {
    return this.http.get<EstadoEnvio>(this.url(id));
  }

  enviar(id: number): Observable<RespuestaEnvio> {
    return this.http.post<RespuestaEnvio>(this.url(id), {});
  }
}
