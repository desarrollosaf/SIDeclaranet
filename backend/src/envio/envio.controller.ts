import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtPayload } from '../auth/guards/jwt-auth.guard';
import { Autenticado } from '../common/autenticado';
import { EnvioService } from './envio.service';

// Envío de la declaración: el dueño sale de la sesión y todas las validaciones se hacen en servidor.
@Controller('declaraciones')
@Autenticado()
export class EnvioController {
  constructor(private readonly envio: EnvioService) {}

  @Get(':id/enviar')
  estado(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const usuario = req['user'] as JwtPayload;
    return this.envio.estado(id, usuario.sub);
  }

  @Post(':id/enviar')
  @HttpCode(HttpStatus.OK)
  enviar(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const usuario = req['user'] as JwtPayload;
    return this.envio.enviar(id, usuario.sub);
  }
}
