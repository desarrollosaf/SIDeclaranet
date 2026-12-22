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
// .hoja es la hoja continua de respaldo; .pagina, cada hoja que arma el paginador.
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

// Paginador en el navegador (sin Chromium en el servidor). El contenido se acomoda en columnas
// CSS del tamaño del área útil de la hoja, así los cortes los hace el navegador con las mismas
// reglas break-inside de la plantilla y no se pierde nada; cada hoja enseña una columna. Lo que
// no toca a la hoja queda con visibility:hidden para que buscar o copiar no lo repita.
// Si el script falla o la CSP lo bloquea, se queda la hoja continua.
const PAGINADOR = `<script>(function(){
var hoja=document.querySelector('.hoja');
var hojas=document.createElement('div');
try{
var enc=hoja.querySelector('.hoja-enc');
var base=hoja.querySelector('.contenido').cloneNode(true);
base.className='flujo';
base.querySelectorAll('style').forEach(function(s){document.head.appendChild(s);});
var nueva=function(flujo){
var p=document.createElement('div');p.className='pagina';
var c=document.createElement('div');c.className='cuerpo';
var f=document.createElement('div');f.className='pie';
c.appendChild(flujo);p.appendChild(enc.cloneNode(true));p.appendChild(c);p.appendChild(f);
hojas.appendChild(p);return p;};
nueva(base);
document.body.appendChild(hojas);
var ancho=base.getBoundingClientRect().width;
var paso=ancho+parseFloat(getComputedStyle(base).columnGap);
var total=Math.max(1,Math.round((base.scrollWidth+paso-ancho)/paso));
var x0=base.getBoundingClientRect().left;
var rangos=Array.from(base.querySelectorAll('*')).map(function(el){
var r=Array.from(el.getClientRects());if(!r.length)return null;
return [Math.floor((Math.min.apply(null,r.map(function(q){return q.left;}))-x0+1)/paso),
Math.floor((Math.max.apply(null,r.map(function(q){return q.right;}))-x0-1)/paso)];});
var copias=[base];
for(var i=1;i<total;i++)copias.push(base.cloneNode(true));
copias.forEach(function(flujo,n){
var p=n?nueva(flujo):hojas.firstChild;
flujo.style.left=-n*paso+'px';
p.querySelector('.pie').textContent='Página '+(n+1)+'/'+total;
flujo.querySelectorAll('*').forEach(function(el,k){
var r=rangos[k];if(r&&(n<r[0]||n>r[1]))el.style.visibility='hidden';});});
hoja.remove();
}catch(e){hojas.remove();}
})();</script>`;

// Vista web del previo de la declaración en captura: el mismo HTML del PDF, repartido en hojas
// A4 horizontales numeradas y sin usar Chromium. Los cortes pueden variar un poco respecto al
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
      .replace('</body>', () => `</div></div>${PAGINADOR}</body>`);
  }
}
