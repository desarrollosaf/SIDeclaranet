import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Aclaracion } from '../database/models/aclaracion.model';
import { DocumentoSatAclaracion } from '../database/models/documento-sat-aclaracion.model';
import { DocumentoSat } from '../database/models/documento-sat.model';
import { ApiExternaController } from './api-externa.controller';
import { ApiExternaService } from './api-externa.service';
import { TokenServicioGuard } from './token-servicio.guard';

@Module({
  imports: [
    SequelizeModule.forFeature(
      [DocumentoSat, Aclaracion, DocumentoSatAclaracion],
      'declaranet',
    ),
  ],
  controllers: [ApiExternaController],
  providers: [ApiExternaService, TokenServicioGuard],
})
export class ApiExternaModule {}
