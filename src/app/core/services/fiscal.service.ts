import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface DeclaracionFiscal {
  /** null = todavía no contesta si está obligado. */
  requiereCargarEvidencia: boolean | null;
  tieneArchivo: boolean;
  /** Adjuntó un acuse, pero el servidor ya no encuentra el archivo. */
  archivoPerdido: boolean;
}

/** Tamaño máximo del acuse en PDF (el servidor lo vuelve a revisar con ARCHIVOS_MAX_MB). */
export const MAX_BYTES_PDF = 5 * 1024 * 1024;

/** Sección «Declaración fiscal»: si está obligado y el acuse del SAT (nuevo: PDF). */
@Injectable({ providedIn: 'root' })
export class FiscalService {
  private readonly http = inject(HttpClient);
  private readonly url = (id: number) => `${environment.apiUrl}/declaraciones/${id}/fiscal`;

  obtener(id: number): Observable<DeclaracionFiscal> {
    return this.http.get<DeclaracionFiscal>(this.url(id));
  }

  guardar(id: number, requiere: boolean, archivo: File | null): Observable<DeclaracionFiscal> {
    const datos = new FormData();
    datos.append('requiereCargarEvidencia', String(requiere));
    if (requiere && archivo) datos.append('archivo', archivo);
    return this.http.put<DeclaracionFiscal>(this.url(id), datos);
  }

  archivo(id: number): Observable<Blob> {
    return this.http.get(`${this.url(id)}/archivo`, { responseType: 'blob' });
  }
}
