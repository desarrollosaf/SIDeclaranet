import { JwtAuthModule } from '../auth/jwt-auth.module';
import { Module, forwardRef } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Aclaracion } from '../database/models/aclaracion.model';
import { DocumentoSatAclaracion } from '../database/models/documento-sat-aclaracion.model';
import { PeriodoAclaracion } from '../database/models/periodo-aclaracion.model';
import { DeclaracionModule } from '../declaracion/declaracion.module';
import { DeclaracionesPdfModule } from '../declaraciones-pdf/declaraciones-pdf.module';
import { AclaracionesController } from './aclaraciones.controller';
import { AclaracionesService } from './aclaraciones.service';

@Module({
  imports: [
    JwtAuthModule,
    forwardRef(() => DeclaracionModule),
    forwardRef(() => DeclaracionesPdfModule),
    SequelizeModule.forFeature(
      [Aclaracion, DocumentoSatAclaracion, PeriodoAclaracion],
      'declaranet',
    ),
  ],
  controllers: [AclaracionesController],
  providers: [AclaracionesService],
  exports: [AclaracionesService],
})
export class AclaracionesModule {}
