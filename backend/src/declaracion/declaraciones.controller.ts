import { Controller, Get, Param, ParseIntPipe, Req } from '@nestjs/common';
import type { Request } from 'express';
import { JwtPayload } from '../auth/guards/jwt-auth.guard';
import { Autenticado } from '../common/autenticado';
import { DeclaracionesService } from './declaraciones.service';

// Inicio del declarante: sus propias declaraciones (el dueño sale de la sesión, nunca del cliente).
@Controller('declaraciones')
@Autenticado()
export class DeclaracionesController {
  constructor(private readonly declaraciones: DeclaracionesService) {}

  @Get()
  listar(@Req() req: Request) {
    const usuario = req['user'] as JwtPayload;
    return this.declaraciones.listar(usuario.sub);
  }

  @Get(':id')
  resumen(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const usuario = req['user'] as JwtPayload;
    return this.declaraciones.resumen(id, usuario.sub);
  }
}
