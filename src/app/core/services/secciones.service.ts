import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type GrupoSeccion = 'patrimonial' | 'intereses';
export type EstadoSeccion = 'pendiente' | 'capturada' | 'ninguno';

/** Entrada del menú de secciones de una declaración. */
export interface SeccionMenu {
  clave: string;
  nombre: string;
  grupo: GrupoSeccion;
  cardinalidad: 'unico' | 'multiple';
  obligatoria: boolean;
  estado: EstadoSeccion;
  visible: boolean;
  disponible: boolean;
}

/** Opción de un catálogo (select). */
export interface OpcionCatalogo {
  id: number;
  nombre: string;
}

export type RegistroSeccion = Record<string, unknown> & { id?: number; tipoOperacionId?: number };

/** Contenido de una sección: registros capturados, catálogos y datos fijos de solo lectura. */
export interface DatosSeccion {
  clave: string;
  editable: boolean;
  ninguno: boolean;
  registros: RegistroSeccion[];
  catalogos: Record<string, OpcionCatalogo[]>;
  fijos?: Record<string, string | null>;
}

/** Llamadas a las secciones de una declaración. */
@Injectable({ providedIn: 'root' })
export class SeccionesService {
  private readonly http = inject(HttpClient);

  private url(declaracionId: number, clave?: string): string {
    const base = `${environment.apiUrl}/declaraciones/${declaracionId}/secciones`;
    return clave ? `${base}/${encodeURIComponent(clave)}` : base;
  }

  listar(declaracionId: number): Observable<SeccionMenu[]> {
    return this.http.get<SeccionMenu[]>(this.url(declaracionId));
  }

  obtener(declaracionId: number, clave: string): Observable<DatosSeccion> {
    return this.http.get<DatosSeccion>(this.url(declaracionId, clave));
  }

  /** Sección de registro único (alta o actualización). */
  guardarUnico(declaracionId: number, clave: string, valores: object): Observable<unknown> {
    return this.http.put(this.url(declaracionId, clave), valores);
  }

  agregar(declaracionId: number, clave: string, valores: object): Observable<unknown> {
    return this.http.post(this.url(declaracionId, clave), valores);
  }

  actualizar(
    declaracionId: number,
    clave: string,
    registroId: number,
    valores: object,
  ): Observable<unknown> {
    return this.http.put(`${this.url(declaracionId, clave)}/${registroId}`, valores);
  }

  baja(declaracionId: number, clave: string, registroId: number): Observable<unknown> {
    return this.http.delete(`${this.url(declaracionId, clave)}/${registroId}`);
  }

  marcarNinguno(declaracionId: number, clave: string): Observable<unknown> {
    return this.http.put(`${this.url(declaracionId, clave)}/ninguno`, {});
  }

  municipios(entidadId: number): Observable<OpcionCatalogo[]> {
    const params = new HttpParams().set('entidad', entidadId);
    return this.http.get<OpcionCatalogo[]>(`${environment.apiUrl}/catalogos/municipios`, {
      params,
    });
  }
}
