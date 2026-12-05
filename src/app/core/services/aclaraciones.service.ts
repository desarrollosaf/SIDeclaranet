import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type EstadoAclaracion = 'no-disponible' | 'disponible' | 'enviada';

export interface SeccionAclaracion {
  clave: string;
  nombre: string;
  observaciones: string | null;
  tieneArchivo: boolean;
}

export interface AclaracionesDeclaracion {
  estado: EstadoAclaracion;
  secciones: SeccionAclaracion[];
}

/** Clave de la única sección cuya aclaración admite un PDF. */
export const CLAVE_FISCAL = 'declaracion-fiscal';

/** Aclaraciones por sección de una declaración enviada (dentro del periodo vigente). */
@Injectable({ providedIn: 'root' })
export class AclaracionesService {
  private readonly http = inject(HttpClient);
  private readonly url = (id: number) => `${environment.apiUrl}/declaraciones/${id}/aclaraciones`;

  listar(id: number): Observable<AclaracionesDeclaracion> {
    return this.http.get<AclaracionesDeclaracion>(this.url(id));
  }

  guardar(
    id: number,
    clave: string,
    observaciones: string,
    archivo: File | null,
  ): Observable<SeccionAclaracion> {
    const datos = new FormData();
    datos.append('observaciones', observaciones);
    if (archivo) datos.append('archivo', archivo);
    return this.http.put<SeccionAclaracion>(`${this.url(id)}/${encodeURIComponent(clave)}`, datos);
  }

  archivoFiscal(id: number): Observable<Blob> {
    return this.http.get(`${this.url(id)}/${CLAVE_FISCAL}/archivo`, { responseType: 'blob' });
  }

  enviar(id: number): Observable<{ fechaEnvioAclaracion: string }> {
    return this.http.post<{ fechaEnvioAclaracion: string }>(`${this.url(id)}/enviar`, {});
  }
}
