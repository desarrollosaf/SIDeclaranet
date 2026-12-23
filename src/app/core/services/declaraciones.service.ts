import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { leerErrorDeBlob } from './leer-error-blob';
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
  /** Si la declaración enviada puede recibir aclaraciones (periodo vigente). */
  aclaracion: 'no-disponible' | 'disponible' | 'enviada';
  /** Si no es null, el PDF aún no se puede ver: «1 de mayo de 2026». */
  pdfDisponibleDesde: string | null;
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

  /** Previo en HTML de la declaración en captura (solo dueño). */
  vista(id: number): Observable<string> {
    return this.http.get(`${this.url}/${id}/vista`, { responseType: 'text' });
  }

  /** PDF de la declaración enviada (solo dueño). */
  pdf(id: number): Observable<Blob> {
    return this.http.get(`${this.url}/${id}/pdf`, { responseType: 'blob' }).pipe(leerErrorDeBlob());
  }
}
