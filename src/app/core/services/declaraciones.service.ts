import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type VersionDeclaracion = 'completa' | 'reducida';

export interface DeclaracionResumen {
  id: number;
  tipoMovimientoId: number;
  tipoMovimiento: string;
  estatusId: number;
  estatus: string;
  obligado: boolean;
  fechaDeclaracion: string | null;
  fechaEnvio: string | null;
  version: VersionDeclaracion;
  editable: boolean;
  /** Lo llena la fase de aclaraciones; mientras no venga se trata como no disponible. */
  aclaracion?: 'no-disponible' | 'disponible' | 'enviada';
}

/** Declaraciones del servidor público de la sesión. */
@Injectable({ providedIn: 'root' })
export class DeclaracionesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/declaraciones`;

  misDeclaraciones(): Observable<DeclaracionResumen[]> {
    return this.http.get<DeclaracionResumen[]>(this.url);
  }

  resumen(id: number): Observable<DeclaracionResumen> {
    return this.http.get<DeclaracionResumen>(`${this.url}/${id}`);
  }

  /** PDF de la declaración enviada (solo dueño). */
  pdf(id: number): Observable<Blob> {
    return this.http.get(`${this.url}/${id}/pdf`, { responseType: 'blob' });
  }
}
