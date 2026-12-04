import { Global, Module } from '@nestjs/common';
import { ArchivosService } from './archivos.service';
import { PdfService } from './pdf.service';
import { PlantillasService } from './plantillas.service';

const SERVICIOS = [ArchivosService, PdfService, PlantillasService];

@Global()
@Module({ providers: SERVICIOS, exports: SERVICIOS })
export class DocumentosModule {}
