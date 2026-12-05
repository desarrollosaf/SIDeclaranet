import { Controller, Get, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { Autenticado } from '../common/autenticado';
import { usuarioDeSesion } from '../common/usuario-sesion';
import { InteresesService } from './intereses.service';

// Declaraciones de intereses (tipo 5): lista e inicio de una nueva.
@Controller('intereses')
@Autenticado()
export class InteresesController {
  constructor(private readonly intereses: InteresesService) {}

  @Get()
  listar(@Req() req: Request) {
    return this.intereses.listar(usuarioDeSesion(req));
  }

  @Post()
  iniciar(@Req() req: Request) {
    return this.intereses.iniciar(usuarioDeSesion(req));
  }
}
