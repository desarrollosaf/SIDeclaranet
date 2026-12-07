import { JwtAuthModule } from '../auth/jwt-auth.module';
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { FolioIntereses } from '../database/models/folio-intereses.model';
import { DeclaracionModule } from '../declaracion/declaracion.module';
import { InteresesController } from './intereses.controller';
import { InteresesService } from './intereses.service';

@Module({
  imports: [
    JwtAuthModule,
    DeclaracionModule,
    SequelizeModule.forFeature([FolioIntereses], 'declaranet'),
  ],
  controllers: [InteresesController],
  providers: [InteresesService],
})
export class InteresesModule {}
