import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { Autenticado } from '../common/autenticado';
import type { JwtPayload } from './guards/jwt-auth.guard';
import { LimiteIntentosService } from './limite-intentos.service';
import { SesionesCerradasService } from './sesiones-cerradas.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly limite: LimiteIntentosService,
    private readonly cerradas: SesionesCerradasService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto, @Req() req: Request) {
    const ip = req.ip;
    // 429 si la IP o el correo ya agotaron sus intentos fallidos. El intento se cuenta desde
    // ahora y solo se descuenta si no resulta ser un fallo.
    const liberar = this.limite.reservar(ip, loginDto.email);
    try {
      const respuesta = await this.authService.login(
        loginDto.email,
        loginDto.password,
      );
      liberar();
      this.limite.reiniciar(loginDto.email);
      return respuesta;
    } catch (error) {
      if (!(error instanceof UnauthorizedException)) liberar();
      throw error;
    }
  }

  // Renueva el plazo de inactividad cuando el usuario trabaja sin pedir datos
  // (p. ej. llenando un formulario largo). El token nuevo viaja en la cabecera.
  @Post('renovar')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Autenticado()
  renovar(): void {}

  // Anula el token de esta sesión (y sus renovaciones) aunque alguien lo haya copiado.
  @Post('cerrar-sesion')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Autenticado()
  cerrarSesion(@Req() req: Request): void {
    this.cerradas.cerrar((req['user'] as JwtPayload).sid);
  }

  @Get('me')
  @Autenticado()
  me(@Req() req: Request) {
    const usuario = req['user'] as JwtPayload;
    return this.authService.perfil(usuario.sub);
  }
}
