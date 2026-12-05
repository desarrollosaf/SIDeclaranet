import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { LimiteIntentosService } from '../auth/limite-intentos.service';
import { MODELOS_ACCESO, MODELOS_DECLARANET } from '../database/models';
import { DeclaracionesPdfModule } from '../declaraciones-pdf/declaraciones-pdf.module';
import { AlmacenTokensService } from './almacen-tokens.service';
import { SolicitudController } from './solicitud.controller';
import { SolicitudService } from './solicitud.service';
import { LIMITE_SOLICITUD } from './solicitud.tokens';

@Module({
  imports: [
    DeclaracionesPdfModule,
    SequelizeModule.forFeature([...MODELOS_ACCESO]),
    SequelizeModule.forFeature(MODELOS_DECLARANET, 'declaranet'),
  ],
  controllers: [SolicitudController],
  providers: [
    SolicitudService,
    AlmacenTokensService,
    {
      provide: LIMITE_SOLICITUD,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => new LimiteIntentosService(config),
    },
  ],
})
export class SolicitudModule {}
