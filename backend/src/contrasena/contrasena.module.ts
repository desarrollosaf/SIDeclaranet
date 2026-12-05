import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { JwtAuthModule } from '../auth/jwt-auth.module';
import { LimiteIntentosService } from '../auth/limite-intentos.service';
import { MODELOS_ACCESO } from '../database/models';
import { ContrasenaController } from './contrasena.controller';
import { MODELOS_CONTRASENA } from './contrasena.modelos';
import { ContrasenaService } from './contrasena.service';
import { LIMITE_CAMBIO, LIMITE_OLVIDE } from './contrasena.tokens';

const limite = (provide: string) => ({
  provide,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => new LimiteIntentosService(config),
});

@Module({
  imports: [
    JwtAuthModule,
    SequelizeModule.forFeature(MODELOS_ACCESO),
    SequelizeModule.forFeature(MODELOS_CONTRASENA, 'declaranet'),
  ],
  controllers: [ContrasenaController],
  providers: [ContrasenaService, limite(LIMITE_OLVIDE), limite(LIMITE_CAMBIO)],
})
export class ContrasenaModule {}
