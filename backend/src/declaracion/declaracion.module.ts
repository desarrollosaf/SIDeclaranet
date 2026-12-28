import { JwtAuthModule } from '../auth/jwt-auth.module';
import { Module, forwardRef } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { AclaracionesModule } from '../aclaraciones/aclaraciones.module';
import { MODELOS_ACCESO, MODELOS_DECLARANET } from '../database/models';
import { DeclaracionAccesoService } from './declaracion-acceso.service';
import { DeclaracionesController } from './declaraciones.controller';
import { DeclaracionesService } from './declaraciones.service';
import { TurnosDeclaracionService } from './turnos-declaracion.service';

@Module({
  imports: [
    JwtAuthModule,
    // Ciclo con aclaraciones: el resumen muestra si la aclaración está disponible.
    forwardRef(() => AclaracionesModule),
    SequelizeModule.forFeature([...MODELOS_ACCESO]),
    SequelizeModule.forFeature(MODELOS_DECLARANET, 'declaranet'),
  ],
  controllers: [DeclaracionesController],
  providers: [
    DeclaracionAccesoService,
    DeclaracionesService,
    TurnosDeclaracionService,
  ],
  exports: [
    DeclaracionAccesoService,
    TurnosDeclaracionService,
    SequelizeModule,
  ],
})
export class DeclaracionModule {}
