import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { Autenticado } from '../common/autenticado';
import { leerCookieSesion } from './cookie-sesion';
import type { JwtPayload } from './guards/jwt-auth.guard';
import { OrigenPropioGuard } from './guards/origen-propio.guard';
import { LimiteIntentosService } from './limite-intentos.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly limite: LimiteIntentosService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(OrigenPropioGuard)
  async login(
    @Body() loginDto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const ip = req.ip;
    // 429 si la IP o el correo ya agotaron sus intentos fallidos. El intento se cuenta desde
    // ahora y solo se descuenta si no resulta ser un fallo.
    const liberar = this.limite.reservar(ip, loginDto.email);
    try {
      const { sesion, usuario } = await this.authService.login(
        loginDto.email,
        loginDto.password,
      );
      liberar();
      this.limite.reiniciar(loginDto.email);
      const vence = await this.authService.ponerSesion(res, sesion);
      return { usuario, vence };
    } catch (error) {
      if (!(error instanceof UnauthorizedException)) liberar();
      throw error;
    }
  }

  // Renueva el plazo de inactividad cuando el usuario trabaja sin pedir datos
  // (p. ej. llenando un formulario largo). El guard pone la cookie nueva.
  @Post('renovar')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Autenticado()
  renovar(): void {}

  // Anula el token de esta sesión (y sus renovaciones) aunque alguien lo haya copiado.
  @Post('cerrar-sesion')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(OrigenPropioGuard)
  cerrarSesion(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    return this.authService.cerrarSesion(leerCookieSesion(req), res);
  }

  @Get('me')
  @Autenticado()
  me(@Req() req: Request) {
    const usuario = req['user'] as JwtPayload;
    return this.authService.perfil(usuario.sub);
  }
}
