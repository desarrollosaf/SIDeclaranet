import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import { DeclaracionModule } from '../declaracion/declaracion.module';
import { EnvioController } from './envio.controller';
import { EnvioService } from './envio.service';

@Module({
  imports: [DeclaracionModule, SequelizeModule.forFeature([ServidorPublico])],
  controllers: [EnvioController],
  providers: [EnvioService],
})
export class EnvioModule {}
