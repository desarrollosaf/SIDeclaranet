import {
  Controller,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { Autenticado } from '../common/autenticado';
import { usuarioDeSesion } from '../common/usuario-sesion';
import { DeclaracionPdfService } from '../declaraciones-pdf/declaracion-pdf.service';
import { DeclaracionAccesoService } from '../declaracion/declaracion-acceso.service';
import { PlantillasService } from '../documentos/plantillas.service';

// Vista web del previo de la declaración en captura: el mismo HTML del PDF, sin cortes de
// hoja ni descarga y sin usar Chromium. El PDF oficial es otra ruta. Una declaración enviada
// no pasa por aquí (409): su PDF es el que respeta FECHA_LIMITE_MODIFICACION.
@Controller('declaraciones')
@Autenticado()
export class VistaDeclaracionController {
  constructor(
    private readonly acceso: DeclaracionAccesoService,
    private readonly pdf: DeclaracionPdfService,
    private readonly plantillas: PlantillasService,
  ) {}

  @Get(':id/vista')
  @Header('Content-Type', 'text/html; charset=utf-8')
  async vista(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
  ): Promise<string> {
    const declaracion = await this.acceso.obtenerEditable(
      id,
      usuarioDeSesion(req),
    );
    const { html, intereses } = await this.pdf.generarHtml(
      declaracion.servidorPublicoId,
      declaracion.id,
    );
    const img = this.plantillas.imagenBase64(
      intereses ? 'encabezadoInteresesD.jpg' : 'encabezado.jpg',
    );
    const encabezado = `<img src="${img}" alt="" style="display:block;width:100%;max-width:1000px;margin:0 auto 16px;" />`;
    return html.replace('<body>', `<body>${encabezado}`);
  }
}
