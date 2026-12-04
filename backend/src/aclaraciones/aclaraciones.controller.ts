import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { LIMITE_MULTER, type ArchivoSubido } from '../common/archivo-subido';
import { Autenticado } from '../common/autenticado';
import { usuarioDeSesion as usuario } from '../common/usuario-sesion';
import { DeclaracionAccesoService } from '../declaracion/declaracion-acceso.service';
import { AclaracionesService } from './aclaraciones.service';
import { GuardarAclaracionDto } from './dto/guardar-aclaracion.dto';

// Aclaraciones de una declaración ya enviada, por sección, dentro del periodo vigente.
@Controller('declaraciones/:id/aclaraciones')
@Autenticado()
export class AclaracionesController {
  constructor(
    private readonly acceso: DeclaracionAccesoService,
    private readonly aclaraciones: AclaracionesService,
  ) {}

  @Get()
  async listar(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const declaracion = await this.acceso.obtenerPropia(id, usuario(req));
    return this.aclaraciones.listar(declaracion);
  }

  @Get('declaracion-fiscal/archivo')
  async archivoFiscal(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
  ) {
    const declaracion = await this.acceso.obtenerPropia(id, usuario(req));
    return this.aclaraciones.descargarFiscal(declaracion);
  }

  @Post('enviar')
  @HttpCode(HttpStatus.OK)
  async enviar(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const declaracion = await this.acceso.obtenerPropia(id, usuario(req));
    return this.aclaraciones.enviar(declaracion);
  }

  @Put(':clave')
  @UseInterceptors(
    FileInterceptor('archivo', {
      limits: { fileSize: LIMITE_MULTER, files: 1 },
    }),
  )
  async guardar(
    @Param('id', ParseIntPipe) id: number,
    @Param('clave') clave: string,
    @Body() dto: GuardarAclaracionDto,
    @UploadedFile() archivo: ArchivoSubido | undefined,
    @Req() req: Request,
  ) {
    const declaracion = await this.acceso.obtenerPropia(id, usuario(req));
    return this.aclaraciones.guardar(
      declaracion,
      clave,
      dto.observaciones,
      archivo,
    );
  }
}
