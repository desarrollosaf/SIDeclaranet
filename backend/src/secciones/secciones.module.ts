import { Module } from '@nestjs/common';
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

@Module({
  imports: [
    DeclaracionModule,
    FiscalModule,
    SequelizeModule.forFeature([ServidorPublico]),
    SequelizeModule.forFeature(MODELOS_SECCIONES, 'declaranet'),
  ],
  controllers: [SeccionesController, CatalogosController],
  providers: [
    SeccionesService,
    DatosGeneralesManejador,
    DomicilioManejador,
    // Las secciones sin manejador responden 404 "no disponible todavía".
    {
      provide: MANEJADORES_SECCIONES,
      inject: [DatosGeneralesManejador, DomicilioManejador],
      useFactory: (...manejadores: ManejadorSeccion[]) => manejadores,
    },
    // Listas anidadas por clave/sub: agregar aquí el manejador y su inject.
    {
      provide: MANEJADORES_SUBLISTAS,
      inject: [],
      useFactory: (...manejadores: ManejadorSubLista[]) => manejadores,
    },
    // Lista blanca de catálogos dependientes (GET /catalogos/:nombre?padre=). Cada sección que
    // necesite uno (descripcionesInversion, grados...) agrega su catalogoDependiente(...) aquí.
    {
      provide: CATALOGOS_DEPENDIENTES,
      inject: [getModelToken(Municipio, 'declaranet')],
      useFactory: (municipio: typeof Municipio): CatalogoDependiente[] => [
        catalogoDependiente('municipios', municipio, 'municipio', 'entidadId'),
      ],
    },
  ],
})
export class SeccionesModule {}
