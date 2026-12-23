import { Global, Module } from '@nestjs/common';
import { ArchivosService } from './archivos.service';
import { CorreoService } from './correo.service';
import { GeneradorPdfService } from './generador-pdf.service';
import { MotorPdfService } from './motor-pdf.service';
import { PdfCacheService } from './pdf-cache.service';
import { PdfService } from './pdf.service';
import { PlantillasService } from './plantillas.service';

const SERVICIOS = [
  ArchivosService,
  CorreoService,
  PdfService,
  MotorPdfService,
  GeneradorPdfService,
  PdfCacheService,
  PlantillasService,
];

@Global()
@Module({ providers: SERVICIOS, exports: SERVICIOS })
export class DocumentosModule {}
