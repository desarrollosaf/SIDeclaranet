import {
  ConflictException,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Req,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { Autenticado } from '../common/autenticado';
import { usuarioDeSesion } from '../common/usuario-sesion';
import {
  DeclaracionAccesoService,
  estaEnviada,
} from '../declaracion/declaracion-acceso.service';
import {
  antesDeFechaLimite,
  textoFechaLimite,
} from '../declaracion/fecha-limite-modificacion';
import { respuestaPdf } from '../documentos/respuestas';
import { DeclaracionPdfService, NOMBRE_PDF } from './declaracion-pdf.service';

/** Mismo texto que el inicio del sistema anterior. */
export const mensajeFechaLimite = (fecha: string) =>
  `Podrá visualizar su declaración a partir del ${textoFechaLimite(fecha)}`;

// PDF de la declaración del propio declarante (siempre se revisa el dueño).
// Como «Ver declaración» del sistema anterior, también mientras se captura: sale como
// BORRADOR. Una modificación enviada no se muestra antes de FECHA_LIMITE_MODIFICACION.
@Controller('declaraciones/:id/pdf')
@Autenticado()
export class DeclaracionPdfController {
  constructor(
    private readonly acceso: DeclaracionAccesoService,
    private readonly servicio: DeclaracionPdfService,
    private readonly config: ConfigService,
  ) {}

  @Get()
  async pdf(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const declaracion = await this.acceso.obtenerPropia(
      id,
      usuarioDeSesion(req),
    );
    const enviada = estaEnviada(declaracion);
    const fechaLimite = this.config.get<string | null>(
      'modificacion.fechaLimite',
    );
    if (
      enviada &&
      fechaLimite &&
      antesDeFechaLimite(declaracion.tipoMovimientoId, fechaLimite)
    ) {
      throw new ConflictException(mensajeFechaLimite(fechaLimite));
    }
    const pdf = await this.servicio.generar(
      declaracion.servidorPublicoId,
      declaracion.id,
      !enviada,
    );
    return respuestaPdf(pdf, NOMBRE_PDF);
  }
}
