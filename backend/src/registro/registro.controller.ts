import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  ParseIntPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { LimiteIntentosService } from '../auth/limite-intentos.service';
import { RegistroDto } from './dto/registro.dto';
import { LIMITE_REGISTRO } from './registro.tokens';
import { RegistroService } from './registro.service';

// Endpoints públicos (sin sesión): el declarante todavía no tiene cuenta.
@Controller('registro')
export class RegistroController {
  constructor(
    private readonly registroService: RegistroService,
    @Inject(LIMITE_REGISTRO) private readonly limite: LimiteIntentosService,
  ) {}

  @Get('dependencias')
  dependencias() {
    return this.registroService.dependencias();
  }

  @Get('direcciones')
  direcciones(@Query('dependencia', ParseIntPipe) dependencia: number) {
    return this.registroService.direcciones(dependencia);
  }

  @Get('departamentos')
  departamentos(@Query('direccion', ParseIntPipe) direccion: number) {
    return this.registroService.departamentos(direccion);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async registrar(@Body() dto: RegistroDto, @Req() req: Request) {
    const ip = req.ip;
    // 429 si la IP o el correo ya agotaron sus intentos fallidos. El intento se cuenta desde
    // ahora y solo se descuenta si no resulta ser un fallo.
    const liberar = this.limite.reservar(ip, dto.email);
    try {
      const respuesta = await this.registroService.registrar(dto);
      liberar();
      return respuesta;
    } catch (error) {
      // Datos que no coinciden o cuenta/correo repetidos cuentan como intento fallido.
      const estado = (error as { getStatus?: () => number }).getStatus?.();
      if (estado !== 422 && estado !== 409) liberar();
      throw error;
    }
  }
}
