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

// Estilos de la hoja: A4 horizontal centrada sobre fondo gris, con los márgenes del PDF
// (8/40.39/15/25 mm), su encabezado (16 mm, 10 mm, 270 mm de ancho) y su pie (762.7 pt).
// .hoja es la hoja continua de respaldo; .pagina, cada hoja que arma el paginador del front
// (paginar-vista.ts). Aquí no va ningún <script>: la CSP de producción lo bloquea.
const MARCO_CSS = `<style>
body{background:#54585c;margin:0}
.hoja,.pagina{position:relative;box-sizing:border-box;width:297mm;margin:18px auto;background:#fff;box-shadow:0 2px 12px rgba(0,0,0,.45)}
.hoja{min-height:210mm;padding:40.39mm 15mm 25mm 8mm}
.pagina{height:210mm;overflow:hidden}
.hoja-enc{position:absolute;left:0;top:0;width:297mm;height:40mm}
.hoja-enc img{position:absolute;left:16mm;top:10mm;width:270mm}
.cuerpo{position:absolute;left:8mm;top:40.39mm;width:274mm;height:144.61mm;overflow:hidden}
.flujo{position:absolute;left:0;top:0;width:274mm;height:144.61mm;column-width:274mm;column-gap:20mm;column-fill:auto}
.pie{position:absolute;left:762.7pt;top:198mm;white-space:nowrap;font-family:helvetica,Arial,'Liberation Sans',sans-serif;font-size:8pt}
@page{size:A4 landscape;margin:0}
@media print{body{background:none}.pagina{margin:0;box-shadow:none;break-after:page}.pagina:last-child{break-after:auto}}
</style>`;

// Vista web del previo de la declaración en captura: el mismo HTML del PDF, que el front reparte
// en hojas A4 horizontales numeradas y sin usar Chromium. Los cortes pueden variar un poco respecto al
// PDF oficial, que es otra ruta. Una declaración enviada no pasa por aquí (409): su PDF es el
// que respeta FECHA_LIMITE_MODIFICACION.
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
    const encabezado = `<div class="hoja-enc"><img src="${img}" alt="" /></div>`;
    return html
      .replace('</head>', `${MARCO_CSS}</head>`)
      .replace(
        '<body>',
        `<body><div class="hoja">${encabezado}<div class="contenido">`,
      )
      .replace('</body>', '</div></div></body>');
  }
}
