import { Module } from '@nestjs/common';
import { JwtAuthModule } from '../auth/jwt-auth.module';
import { DeclaracionesPdfModule } from '../declaraciones-pdf/declaraciones-pdf.module';
import { DeclaracionModule } from '../declaracion/declaracion.module';
import { DocumentosModule } from '../documentos/documentos.module';
import { VistaDeclaracionController } from './vista-declaracion.controller';

@Module({
  imports: [
    JwtAuthModule,
    DeclaracionModule,
    DeclaracionesPdfModule,
    DocumentosModule,
  ],
  controllers: [VistaDeclaracionController],
})
export class VistaDeclaracionModule {}
