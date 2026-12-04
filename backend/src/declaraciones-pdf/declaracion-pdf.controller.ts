import {
  ConflictException,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { Autenticado } from '../common/autenticado';
import { usuarioDeSesion } from '../common/usuario-sesion';
import {
  DeclaracionAccesoService,
  estaEnviada,
} from '../declaracion/declaracion-acceso.service';
import { respuestaPdf } from '../documentos/respuestas';
import { DeclaracionPdfService, NOMBRE_PDF } from './declaracion-pdf.service';

export const MENSAJE_PDF_NO_ENVIADA =
  'El PDF estará disponible cuando envíe la declaración';

// PDF de la declaración del propio declarante. Como en el inicio del sistema anterior,
// solo de declaraciones enviadas; a diferencia de él, siempre se revisa el dueño.
@Controller('declaraciones/:id/pdf')
@Autenticado()
export class DeclaracionPdfController {
  constructor(
    private readonly acceso: DeclaracionAccesoService,
    private readonly servicio: DeclaracionPdfService,
  ) {}

  @Get()
  async pdf(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const declaracion = await this.acceso.obtenerPropia(
      id,
      usuarioDeSesion(req),
    );
    if (!estaEnviada(declaracion)) {
      throw new ConflictException(MENSAJE_PDF_NO_ENVIADA);
    }
    const pdf = await this.servicio.generar(
      declaracion.servidorPublicoId,
      declaracion.id,
    );
    return respuestaPdf(pdf, NOMBRE_PDF);
  }
}
