import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import { DeclaracionModule } from '../declaracion/declaracion.module';
import { CatalogosController } from './catalogos.controller';
import { DatosGeneralesManejador } from './manejadores/datos-generales.manejador';
import { DomicilioManejador } from './manejadores/domicilio.manejador';
import { ManejadorSeccion } from './manejadores/manejador-seccion';
import { MODELOS_SECCIONES } from './modelos';
import { SeccionesController } from './secciones.controller';
import { SeccionesService } from './secciones.service';
import { MANEJADORES_SECCIONES } from './secciones.tokens';

@Module({
  imports: [
    DeclaracionModule,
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
  ],
})
export class SeccionesModule {}
