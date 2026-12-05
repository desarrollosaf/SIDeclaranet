import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { MODELOS_ACCESO, MODELOS_DECLARANET } from '../database/models';
import { DeclaracionAccesoService } from './declaracion-acceso.service';
import { DeclaracionesController } from './declaraciones.controller';
import { DeclaracionesService } from './declaraciones.service';

@Module({
  imports: [
    SequelizeModule.forFeature([...MODELOS_ACCESO]),
    SequelizeModule.forFeature(MODELOS_DECLARANET, 'declaranet'),
  ],
  controllers: [DeclaracionesController],
  providers: [DeclaracionAccesoService, DeclaracionesService],
  exports: [DeclaracionAccesoService, SequelizeModule],
})
export class DeclaracionModule {}
