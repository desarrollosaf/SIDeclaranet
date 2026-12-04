import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface OpcionCatalogo {
  id: number;
  nombre: string;
}

/** Datos del formulario de registro de usuarios (los mismos nombres que espera el backend). */
export interface DatosRegistro {
  rfc: string;
  homoclave: string;
  curp: string;
  nombre: string;
  primerApellido: string;
  segundoApellido?: string;
  cveIssemym: string;
  tipoDependencia: number;
  tipoDireccion: number;
  tipoDepartamento: number;
  email: string;
  confirmarEmail: string;
  password: string;
  confirmarPassword: string;
  aceptaAviso: boolean;
}

/** Llamadas públicas (sin sesión) del registro de usuarios. */
@Injectable({ providedIn: 'root' })
export class RegistroService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/registro`;

  dependencias(): Observable<OpcionCatalogo[]> {
    return this.http.get<OpcionCatalogo[]>(`${this.url}/dependencias`);
  }

  direcciones(dependencia: number): Observable<OpcionCatalogo[]> {
    const params = new HttpParams().set('dependencia', dependencia);
    return this.http.get<OpcionCatalogo[]>(`${this.url}/direcciones`, { params });
  }

  departamentos(direccion: number): Observable<OpcionCatalogo[]> {
    const params = new HttpParams().set('direccion', direccion);
    return this.http.get<OpcionCatalogo[]>(`${this.url}/departamentos`, { params });
  }

  registrar(datos: DatosRegistro): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(this.url, datos);
  }
}
