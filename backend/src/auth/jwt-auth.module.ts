import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { SequelizeModule } from '@nestjs/sequelize';
import { MODELOS_ACCESO } from '../database/models';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { SesionesCerradasService } from './sesiones-cerradas.service';

@Module({
  imports: [
    SequelizeModule.forFeature(MODELOS_ACCESO),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('auth.jwtSecret'),
      }),
    }),
  ],
  providers: [AuthService, SesionesCerradasService, JwtAuthGuard, RolesGuard],
  exports: [
    JwtModule,
    AuthService,
    SesionesCerradasService,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class JwtAuthModule {}
