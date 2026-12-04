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

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async solicitar(@Body() dto: SolicitudDto, @Req() req: Request) {
    const ip = req.ip;
    // 429 si la IP o el correo ya agotaron sus intentos fallidos.
    this.limite.verificar(ip, dto.email);
    try {
      return await this.solicitudService.solicitar(dto.email);
    } catch (error) {
      // Correo o declaración que no existen cuentan como intento fallido.
      const estado = (error as { getStatus?: () => number }).getStatus?.();
      if (estado === 404) this.limite.registrarFallo(ip, dto.email);
      throw error;
    }
  }

  @Get(':token')
  detalle(@Param('token') token: string) {
    return this.solicitudService.detalle(token);
  }
}
