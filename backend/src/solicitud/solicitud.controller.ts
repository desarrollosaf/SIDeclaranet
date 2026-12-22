import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { LimiteIntentosService } from '../auth/limite-intentos.service';
import { NOMBRE_PDF } from '../declaraciones-pdf/declaracion-pdf.service';
import { respuestaPdf } from '../documentos/respuestas';
import { SolicitudDto } from './dto/solicitud.dto';
import { SolicitudService } from './solicitud.service';
import { LIMITE_SOLICITUD } from './solicitud.tokens';

// Endpoints públicos (sin sesión): el declarante pide el enlace con su correo personal.
@Controller('solicitud')
export class SolicitudController {
  constructor(
    private readonly solicitudService: SolicitudService,
    @Inject(LIMITE_SOLICITUD) private readonly limite: LimiteIntentosService,
  ) {}

  /** Toda solicitud cuenta para el límite (evita inundar un buzón). */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async solicitar(@Body() dto: SolicitudDto, @Req() req: Request) {
    // Nunca se libera: toda solicitud cuenta.
    this.limite.reservar(req.ip, dto.email);
    return this.solicitudService.solicitar(dto.email);
  }

  /** PDF de la declaración del enlace (se muestra dentro de la página). */
  @Get(':token/pdf')
  async pdf(@Param('token') token: string) {
    return respuestaPdf(await this.solicitudService.pdf(token), NOMBRE_PDF);
  }

  @Get(':token')
  detalle(@Param('token') token: string) {
    return this.solicitudService.detalle(token);
  }
}
