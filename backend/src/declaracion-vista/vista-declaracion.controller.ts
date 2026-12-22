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

// Vista web del previo de la declaración en captura: el mismo HTML del PDF, presentado como
// hoja A4 horizontal (mismos márgenes y encabezado que el PDF) y sin usar Chromium. Es una
// sola hoja continua: no reproduce los cortes de página ni el pie "Página X/Y" del PDF. El PDF
// oficial es otra ruta. Una declaración enviada no pasa por aquí (409): su PDF es el que
// respeta FECHA_LIMITE_MODIFICACION.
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
    // Presenta el previo como la hoja del PDF: A4 horizontal centrada sobre fondo gris, con los
    // mismos márgenes (8/40.39/15/25 mm) y el encabezado en la misma posición (16 mm, 10 mm,
    // 270 mm de ancho). Los estilos del contenido ya vienen en el HTML de la plantilla.
    const marco =
      '<style>' +
      'body{background:#54585c;margin:0}' +
      '.hoja{position:relative;box-sizing:border-box;width:297mm;min-height:210mm;' +
      'margin:18px auto;padding:40.39mm 15mm 25mm 8mm;background:#fff;' +
      'box-shadow:0 2px 12px rgba(0,0,0,.45)}' +
      '.hoja-enc{position:absolute;left:0;top:0;width:297mm;height:40mm}' +
      '.hoja-enc img{position:absolute;left:16mm;top:10mm;width:270mm}' +
      '</style>';
    const encabezado = `<div class="hoja-enc"><img src="${img}" alt="" /></div>`;
    return html
      .replace('</head>', `${marco}</head>`)
      .replace('<body>', `<body><div class="hoja">${encabezado}`)
      .replace('</body>', '</div></body>');
  }
}
