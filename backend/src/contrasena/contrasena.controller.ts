import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import type { JwtPayload } from '../auth/guards/jwt-auth.guard';
import { LimiteIntentosService } from '../auth/limite-intentos.service';
import { Autenticado } from '../common/autenticado';
import { ContrasenaService } from './contrasena.service';
import { LIMITE_CAMBIO, LIMITE_OLVIDE } from './contrasena.tokens';
import { CambiarDto } from './dto/cambiar.dto';
import { OlvideDto } from './dto/olvide.dto';
import { RestablecerDto } from './dto/restablecer.dto';

@Controller('auth/contrasena')
export class ContrasenaController {
  constructor(
    private readonly servicio: ContrasenaService,
    @Inject(LIMITE_OLVIDE) private readonly limiteOlvide: LimiteIntentosService,
    @Inject(LIMITE_CAMBIO) private readonly limiteCambio: LimiteIntentosService,
  ) {}

  /** Público. Cada solicitud cuenta para el límite (evita inundar un buzón). */
  @Post('olvide')
  @HttpCode(HttpStatus.OK)
  async olvide(@Body() dto: OlvideDto, @Req() req: Request) {
    this.limiteOlvide.verificar(req.ip, dto.email);
    this.limiteOlvide.registrarFallo(req.ip, dto.email);
    return this.servicio.solicitar(dto.email);
  }

  /** Público: la pantalla del enlace pregunta si sigue vigente. */
  @Get('restablecer/:token')
  verificar(@Param('token') token: string) {
    return this.servicio.verificar(token);
  }

  @Post('restablecer')
  @HttpCode(HttpStatus.OK)
  restablecer(@Body() dto: RestablecerDto) {
    return this.servicio.restablecer(dto.token, dto.password);
  }

  /** Con sesión: cambia la contraseña sabiendo la actual. */
  @Put()
  @Autenticado()
  async cambiar(@Body() dto: CambiarDto, @Req() req: Request) {
    const usuario = req['user'] as JwtPayload;
    const clave = String(usuario.sub);
    this.limiteCambio.verificar(req.ip, clave);
    try {
      const respuesta = await this.servicio.cambiar(
        usuario.sub,
        dto.actual,
        dto.password,
      );
      this.limiteCambio.reiniciar(clave);
      return respuesta;
    } catch (error) {
      if (error instanceof BadRequestException)
        this.limiteCambio.registrarFallo(req.ip, clave);
      throw error;
    }
  }
}
