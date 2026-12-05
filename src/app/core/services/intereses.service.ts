import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface DeclaracionIntereses {
  id: number;
  folio: number | null;
  estatusId: number;
  estatus: string;
  fechaDeclaracion: string | null;
  fechaEnvio: string | null;
  editable: boolean;
}

/** Declaraciones de intereses (tipo 5) del servidor público de la sesión. */
@Injectable({ providedIn: 'root' })
export class InteresesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/intereses`;

  listar(): Observable<DeclaracionIntereses[]> {
    return this.http.get<DeclaracionIntereses[]>(this.url);
  }

  /** Inicia una nueva copiando los datos de la última declaración. */
  iniciar(): Observable<{ id: number; folio: number }> {
    return this.http.post<{ id: number; folio: number }>(this.url, {});
  }
}
