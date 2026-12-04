import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { LimiteIntentosService } from '../auth/limite-intentos.service';
import { MODELOS_ACCESO, MODELOS_CATALOGO } from '../database/models';
import { RegistroController } from './registro.controller';
import { RegistroService } from './registro.service';
import { LIMITE_REGISTRO } from './registro.tokens';

@Module({
  imports: [
    SequelizeModule.forFeature([...MODELOS_ACCESO, ...MODELOS_CATALOGO]),
  ],
  controllers: [RegistroController],
  providers: [
    RegistroService,
    {
      provide: LIMITE_REGISTRO,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => new LimiteIntentosService(config),
    },
  ],
})
export class RegistroModule {}
