import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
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
import { GuardarFiscalDto } from './dto/guardar-fiscal.dto';
import { FiscalService } from './fiscal.service';

// Sección "Declaración fiscal": ¿está obligado? y el acuse del SAT en PDF.
@Controller('declaraciones/:id/fiscal')
@Autenticado()
export class FiscalController {
  constructor(
    private readonly acceso: DeclaracionAccesoService,
    private readonly fiscal: FiscalService,
  ) {}

  @Get()
  async obtener(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const declaracion = await this.acceso.obtenerPropia(id, usuario(req));
    return this.fiscal.obtener(declaracion.id);
  }

  @Put()
  @UseInterceptors(
    FileInterceptor('archivo', {
      limits: { fileSize: LIMITE_MULTER, files: 1 },
    }),
  )
  async guardar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: GuardarFiscalDto,
    @UploadedFile() archivo: ArchivoSubido | undefined,
    @Req() req: Request,
  ) {
    const declaracion = await this.acceso.obtenerEditable(id, usuario(req));
    return this.fiscal.guardar(
      declaracion.id,
      dto.requiereCargarEvidencia,
      archivo,
    );
  }

  @Get('archivo')
  async archivo(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const declaracion = await this.acceso.obtenerPropia(id, usuario(req));
    return this.fiscal.descargar(declaracion.id);
  }
}
