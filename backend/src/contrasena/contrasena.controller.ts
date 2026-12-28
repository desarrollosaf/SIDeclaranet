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
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from '../auth/auth.service';
import {
  CABECERA_TOKEN_RENOVADO,
  type JwtPayload,
} from '../auth/guards/jwt-auth.guard';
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
    private readonly auth: AuthService,
  ) {}

  /** Público. Cada solicitud cuenta para el límite (evita inundar un buzón). */
  @Post('olvide')
  @HttpCode(HttpStatus.OK)
  async olvide(@Body() dto: OlvideDto, @Req() req: Request) {
    // Nunca se libera: toda solicitud cuenta.
    this.limiteOlvide.reservar(req.ip, dto.email);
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
  async cambiar(
    @Body() dto: CambiarDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const usuario = req['user'] as JwtPayload;
    const clave = String(usuario.sub);
    const liberar = this.limiteCambio.reservar(req.ip, clave);
    let respuesta: { mensaje: string };
    try {
      respuesta = await this.servicio.cambiar(
        usuario.sub,
        dto.actual,
        dto.password,
      );
      liberar();
      this.limiteCambio.reiniciar(clave);
    } catch (error) {
      if (!(error instanceof BadRequestException)) liberar();
      throw error;
    }
    // Las demás sesiones se cierran solas (huella vieja); esta sigue abierta. Reemplaza
    // el token que el guard haya renovado con la huella anterior.
    res.setHeader(
      CABECERA_TOKEN_RENOVADO,
      await this.auth.tokenTrasCambioDeContrasena(usuario),
    );
    return respuesta;
  }
}
