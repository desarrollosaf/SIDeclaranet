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

export type RegistroSeccion = Record<string, unknown> & {
  id?: number;
  tipoOperacionId?: number;
  /** true si el registro ya viajó en una declaración enviada (su baja exige motivo). */
  enviado?: boolean;
};

/** Motivo de baja que acompaña al DELETE de un registro enviado. */
export interface MotivoBajaPeticion {
  motivoBajaId: number;
  motivoBaja?: string | null;
}

/** Contenido de una lista anidada dentro de un registro. */
export interface DatosSubLista {
  clave: string;
  sub: string;
  editable: boolean;
  registros: RegistroSeccion[];
  catalogos: Record<string, OpcionCatalogo[]>;
}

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

  /** Baja de un registro; `motivo` es obligatorio si el registro ya se envió. */
  baja(
    declaracionId: number,
    clave: string,
    registroId: number,
    motivo?: MotivoBajaPeticion,
  ): Observable<unknown> {
    const url = `${this.url(declaracionId, clave)}/${registroId}`;
    return motivo ? this.http.delete(url, { body: motivo }) : this.http.delete(url);
  }

  // ----- Listas anidadas: .../secciones/:clave/:registroId/:sub -----------------

  private urlSub(declaracionId: number, clave: string, registroId: number, sub: string): string {
    return `${this.url(declaracionId, clave)}/${registroId}/${encodeURIComponent(sub)}`;
  }

  obtenerSub(
    declaracionId: number,
    clave: string,
    registroId: number,
    sub: string,
  ): Observable<DatosSubLista> {
    return this.http.get<DatosSubLista>(this.urlSub(declaracionId, clave, registroId, sub));
  }

  agregarSub(
    declaracionId: number,
    clave: string,
    registroId: number,
    sub: string,
    valores: object,
  ): Observable<unknown> {
    return this.http.post(this.urlSub(declaracionId, clave, registroId, sub), valores);
  }

  actualizarSub(
    declaracionId: number,
    clave: string,
    registroId: number,
    sub: string,
    subId: number,
    valores: object,
  ): Observable<unknown> {
    return this.http.put(`${this.urlSub(declaracionId, clave, registroId, sub)}/${subId}`, valores);
  }

  bajaSub(
    declaracionId: number,
    clave: string,
    registroId: number,
    sub: string,
    subId: number,
    motivo?: MotivoBajaPeticion,
  ): Observable<unknown> {
    const url = `${this.urlSub(declaracionId, clave, registroId, sub)}/${subId}`;
    return motivo ? this.http.delete(url, { body: motivo }) : this.http.delete(url);
  }

  marcarNinguno(declaracionId: number, clave: string): Observable<unknown> {
    return this.http.put(`${this.url(declaracionId, clave)}/ninguno`, {});
  }

  quitarNinguno(declaracionId: number, clave: string): Observable<unknown> {
    return this.http.delete(`${this.url(declaracionId, clave)}/ninguno`);
  }

  /** Catálogo dependiente de otro campo (municipios por entidad, etc.): GET /catalogos/:nombre?padre=ID. */
  catalogoDependiente(nombre: string, padreId: number): Observable<OpcionCatalogo[]> {
    const params = new HttpParams().set('padre', padreId);
    return this.http.get<OpcionCatalogo[]>(
      `${environment.apiUrl}/catalogos/${encodeURIComponent(nombre)}`,
      { params },
    );
  }
}
