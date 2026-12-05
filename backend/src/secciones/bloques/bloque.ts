import { Type } from '@nestjs/common';
import { ModelCtor } from 'sequelize-typescript';
import {
  ManejadorSeccion,
  ManejadorSubLista,
} from '../manejadores/manejador-seccion';

/** Catálogo dependiente de un bloque (GET /catalogos/:nombre?padre=ID). */
export interface CatalogoDependienteBloque {
  nombre: string;
  modelo: ModelCtor;
  columnaTexto: string;
  columnaPadre: string;
  orden?: 'id' | 'nombre';
}

/** Lo que cada bloque de secciones aporta al módulo (se registra en secciones.module.ts). */
export interface BloqueSecciones {
  modelos: ModelCtor[];
  manejadores: Type<ManejadorSeccion>[];
  sublistas: Type<ManejadorSubLista>[];
  catalogosDependientes: CatalogoDependienteBloque[];
}

export const bloqueVacio = (): BloqueSecciones => ({
  modelos: [],
  manejadores: [],
  sublistas: [],
  catalogosDependientes: [],
});
