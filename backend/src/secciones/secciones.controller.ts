import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtPayload } from '../auth/guards/jwt-auth.guard';
import { Autenticado } from '../common/autenticado';
import { SeccionesService } from './secciones.service';

// Secciones de una declaración propia. El dueño sale de la sesión, nunca del cliente; el
// acceso (404 si es de otro, 409 si ya se envió) lo resuelve DeclaracionAccesoService.
@Controller('declaraciones/:id/secciones')
@Autenticado()
export class SeccionesController {
  constructor(private readonly secciones: SeccionesService) {}

  private usuario(req: Request): number {
    return (req['user'] as JwtPayload).sub;
  }

  @Get()
  menu(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    return this.secciones.menu(id, this.usuario(req));
  }

  @Get(':clave')
  detalle(
    @Param('id', ParseIntPipe) id: number,
    @Param('clave') clave: string,
    @Req() req: Request,
  ) {
    return this.secciones.detalle(id, this.usuario(req), clave);
  }

  // Sección única: crea o actualiza.
  @Put(':clave')
  guardar(
    @Param('id', ParseIntPipe) id: number,
    @Param('clave') clave: string,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    return this.secciones.guardar(id, this.usuario(req), clave, body);
  }

  // Declarada antes que :registroId para que "ninguno" no se tome como id.
  @Put(':clave/ninguno')
  ninguno(
    @Param('id', ParseIntPipe) id: number,
    @Param('clave') clave: string,
    @Req() req: Request,
  ) {
    return this.secciones.marcarNinguno(id, this.usuario(req), clave);
  }

  // Quita la marca "Ninguno". También antes de :registroId.
  @Delete(':clave/ninguno')
  quitarNinguno(
    @Param('id', ParseIntPipe) id: number,
    @Param('clave') clave: string,
    @Req() req: Request,
  ) {
    return this.secciones.quitarNinguno(id, this.usuario(req), clave);
  }

  @Post(':clave')
  crear(
    @Param('id', ParseIntPipe) id: number,
    @Param('clave') clave: string,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    return this.secciones.crear(id, this.usuario(req), clave, body);
  }

  @Put(':clave/:registroId')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Param('clave') clave: string,
    @Param('registroId', ParseIntPipe) registroId: number,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    return this.secciones.actualizar(
      id,
      this.usuario(req),
      clave,
      registroId,
      body,
    );
  }

  @Delete(':clave/:registroId')
  baja(
    @Param('id', ParseIntPipe) id: number,
    @Param('clave') clave: string,
    @Param('registroId', ParseIntPipe) registroId: number,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    // Body opcional: { motivoBajaId?, motivoBaja? } (obligatorio si el registro ya se envió).
    return this.secciones.baja(id, this.usuario(req), clave, registroId, body);
  }

  // ----- Listas anidadas dentro de un registro (empleos de la pareja, etc.) -----

  @Get(':clave/:registroId/:sub')
  detalleSub(
    @Param('id', ParseIntPipe) id: number,
    @Param('clave') clave: string,
    @Param('registroId', ParseIntPipe) registroId: number,
    @Param('sub') sub: string,
    @Req() req: Request,
  ) {
    return this.secciones.detalleSub(
      id,
      this.usuario(req),
      clave,
      registroId,
      sub,
    );
  }

  @Post(':clave/:registroId/:sub')
  crearSub(
    @Param('id', ParseIntPipe) id: number,
    @Param('clave') clave: string,
    @Param('registroId', ParseIntPipe) registroId: number,
    @Param('sub') sub: string,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    return this.secciones.crearSub(
      id,
      this.usuario(req),
      clave,
      registroId,
      sub,
      body,
    );
  }

  @Put(':clave/:registroId/:sub/:subId')
  actualizarSub(
    @Param('id', ParseIntPipe) id: number,
    @Param('clave') clave: string,
    @Param('registroId', ParseIntPipe) registroId: number,
    @Param('sub') sub: string,
    @Param('subId', ParseIntPipe) subId: number,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    return this.secciones.actualizarSub(
      id,
      this.usuario(req),
      clave,
      registroId,
      sub,
      subId,
      body,
    );
  }

  @Delete(':clave/:registroId/:sub/:subId')
  bajaSub(
    @Param('id', ParseIntPipe) id: number,
    @Param('clave') clave: string,
    @Param('registroId', ParseIntPipe) registroId: number,
    @Param('sub') sub: string,
    @Param('subId', ParseIntPipe) subId: number,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    return this.secciones.bajaSub(
      id,
      this.usuario(req),
      clave,
      registroId,
      sub,
      subId,
      body,
    );
  }
}
