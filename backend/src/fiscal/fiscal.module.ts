import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { DocumentoSat } from '../database/models/documento-sat.model';
import { DeclaracionModule } from '../declaracion/declaracion.module';
import { FiscalController } from './fiscal.controller';
import { FiscalService } from './fiscal.service';

@Module({
  imports: [
    DeclaracionModule,
    SequelizeModule.forFeature([DocumentoSat], 'declaranet'),
  ],
  controllers: [FiscalController],
  providers: [FiscalService],
  exports: [FiscalService],
})
export class FiscalModule {}
