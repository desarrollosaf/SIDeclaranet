import { JwtAuthModule } from '../auth/jwt-auth.module';
import { Module } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { getModelToken, SequelizeModule } from '@nestjs/sequelize';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import { DeclaracionModule } from '../declaracion/declaracion.module';
import { FiscalModule } from '../fiscal/fiscal.module';
import { CatalogosController } from './catalogos.controller';
import { DatosGeneralesManejador } from './manejadores/datos-generales.manejador';
import { DomicilioManejador } from './manejadores/domicilio.manejador';
import { ManejadorSeccion } from './manejadores/manejador-seccion';
import { MODELOS_SECCIONES } from './modelos';
import { SeccionesController } from './secciones.controller';
import { SeccionesService } from './secciones.service';
import { Municipio } from './modelos/catalogos.model';
import { catalogoDependiente, CatalogoDependiente } from './catalogos';
import { ManejadorSubLista } from './manejadores/manejador-seccion';
import {
  CATALOGOS_DEPENDIENTES,
  MANEJADORES_SECCIONES,
  MANEJADORES_SUBLISTAS,
} from './secciones.tokens';
import { BLOQUE_PATRIMONIAL } from './bloques/patrimonial';
import { BLOQUE_PERSONAS } from './bloques/personas';
import { BLOQUE_BIENES } from './bloques/bienes';
import { BLOQUE_INTERESES_A } from './bloques/intereses-a';
import { BLOQUE_INTERESES_B } from './bloques/intereses-b';

// Bloques de secciones: cada uno declara sus modelos, manejadores, sublistas y catálogos.
const BLOQUES = [
  BLOQUE_PATRIMONIAL,
  BLOQUE_PERSONAS,
  BLOQUE_BIENES,
  BLOQUE_INTERESES_A,
  BLOQUE_INTERESES_B,
];
const MANEJADORES = [
  DatosGeneralesManejador,
  DomicilioManejador,
  ...BLOQUES.flatMap((b) => b.manejadores),
];
const SUBLISTAS = BLOQUES.flatMap((b) => b.sublistas);
const MODELOS = [
  ...new Set([...MODELOS_SECCIONES, ...BLOQUES.flatMap((b) => b.modelos)]),
];

@Module({
  imports: [
    JwtAuthModule,
    DeclaracionModule,
    FiscalModule,
    SequelizeModule.forFeature([ServidorPublico]),
    SequelizeModule.forFeature(MODELOS, 'declaranet'),
  ],
  controllers: [SeccionesController, CatalogosController],
  providers: [
    SeccionesService,
    ...MANEJADORES,
    ...SUBLISTAS,
    // Las secciones sin manejador responden 404 "no disponible todavía".
    {
      provide: MANEJADORES_SECCIONES,
      inject: MANEJADORES,
      useFactory: (...manejadores: ManejadorSeccion[]) => manejadores,
    },
    // Listas anidadas por clave/sub: agregar aquí el manejador y su inject.
    {
      provide: MANEJADORES_SUBLISTAS,
      inject: SUBLISTAS,
      useFactory: (...manejadores: ManejadorSubLista[]) => manejadores,
    },
    // Lista blanca de catálogos dependientes (GET /catalogos/:nombre?padre=). Cada sección que
    // necesite uno (descripcionesInversion, grados...) agrega su catalogoDependiente(...) aquí.
    {
      provide: CATALOGOS_DEPENDIENTES,
      inject: [getModelToken(Municipio, 'declaranet'), ModuleRef],
      useFactory: (
        municipio: typeof Municipio,
        ref: ModuleRef,
      ): CatalogoDependiente[] => [
        catalogoDependiente('municipios', municipio, 'municipio', 'entidadId'),
        ...BLOQUES.flatMap((b) => b.catalogosDependientes).map((c) =>
          catalogoDependiente(
            c.nombre,
            ref.get(getModelToken(c.modelo, 'declaranet'), { strict: false }),
            c.columnaTexto,
            c.columnaPadre,
            c.orden,
          ),
        ),
      ],
    },
  ],
})
export class SeccionesModule {}
