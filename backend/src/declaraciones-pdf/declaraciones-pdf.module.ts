import { JwtAuthModule } from '../auth/jwt-auth.module';
import { Module } from '@nestjs/common';
import { DeclaracionModule } from '../declaracion/declaracion.module';
import { DeclaracionPdfController } from './declaracion-pdf.controller';
import { DeclaracionPdfService } from './declaracion-pdf.service';
import { CargadorEloquent } from './eloquent/cargador';

@Module({
  imports: [JwtAuthModule, DeclaracionModule],
  controllers: [DeclaracionPdfController],
  providers: [CargadorEloquent, DeclaracionPdfService],
  exports: [DeclaracionPdfService],
})
export class DeclaracionesPdfModule {}
