import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/sequelize';
import { QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { OpcionesPdf } from '../documentos/pdf.service';
import { PdfCacheService } from '../documentos/pdf-cache.service';
import { PlantillasService } from '../documentos/plantillas.service';
import {
  armarAclaraciones,
  arbolAclaraciones,
  CLAVES_SOLO_COMPLETA,
  SECCIONES_ACLARACION,
} from './aclaraciones';
import { compilarBlade, Nodo, renderizarNodos } from './blade/blade';
import { escaparHtml } from './blade/php';
import type { Modelo } from './blade/valores';
import { CargadorEloquent } from './eloquent/cargador';
import { CATALOGO } from './eloquent/catalogo';
import type { Arbol } from './eloquent/tipos';
import { relacionesUsadas, unirArboles } from './eloquent/uso-relaciones';
import { versionDeclaracion } from '../declaracion/version-declaracion';

export type VistaDeclaracion = 'index' | 'indexc';

export const NOMBRE_PDF = 'declaracion.pdf';

const TIPO_MOVIMIENTO_INTERESES = 5;
const FUENTE = "helvetica, Arial, 'Liberation Sans', sans-serif";

/** Vista del PDF según la versión de la declaración (única regla: versionDeclaracion). */
export function elegirVista(
  nivelCargo: string | number | null | undefined,
): VistaDeclaracion {
  return versionDeclaracion(nivelCargo) === 'completa' ? 'index' : 'indexc';
}

/** Imagen del encabezado de TCPDF: x=16 mm, y=10 mm, 270 mm de ancho, en cada página. */
export function encabezadoHtml(imagenUri: string): string {
  return `<div style="position:absolute;left:0;top:0;width:297mm;height:40mm;margin:0;padding:0;"><img src="${imagenUri}" style="position:absolute;left:16mm;top:10mm;width:270mm;"></div>`;
}

/**
 * Pie de TCPDF: helvetica 8, "Página X/Y" alineado a la izquierda a 762.7 pt del borde (el
 * texto de TCPDF siempre arranca ahí, sin importar cuántos dígitos tenga la página), con la
 * línea base a 569.8 pt del borde superior.
 */
export function pieHtml(): string {
  return `<div style="margin:calc(10mm + 0.6pt) 0 0 762.7pt;width:80pt;height:10mm;line-height:10mm;white-space:nowrap;text-align:left;font-family:${FUENTE};font-size:8pt;font-weight:normal;padding:0;">Página <span class="pageNumber"></span>/<span class="totalPages"></span></div>`;
}

/**
 * TCPDF conserva los espacios entre `<td>` y el valor cuando van en el mismo renglón
 * (`<td> @if ... {{ valor }} @endif</td>`); Chromium los descarta, así que se fijan.
 */
export function conservarSangrias(html: string): string {
  return html.replace(
    /(<td\b[^>]*>)([ \t]+)(?=[^\s<])/g,
    (_, celda: string, espacios: string) =>
      celda + '&nbsp;'.repeat(espacios.length),
  );
}

export function documentoHtml(cuerpo: string, anio: number): string {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${escaparHtml(`Declaracion patrimonial e intereses ${anio}`)}</title></head><body>${cuerpo}</body></html>`;
}

@Injectable()
export class DeclaracionPdfService {
  private readonly compiladas = new Map<
    VistaDeclaracion,
    { nodos: Nodo[]; arboles: Record<string, Arbol> }
  >();

  constructor(
    private readonly cargador: CargadorEloquent,
    private readonly plantillas: PlantillasService,
    private readonly cache: PdfCacheService,
    @InjectConnection('declaranet') private readonly declaranet: Sequelize,
    @InjectConnection() private readonly principal: Sequelize,
  ) {}

  /** PDF de la declaración del servidor (el dueño ya se verificó en el controlador). */
  async generar(
    servidorId: number,
    declaracionId: number,
    cachear = false,
  ): Promise<Buffer> {
    const { html, intereses } = await this.generarHtml(
      servidorId,
      declaracionId,
    );
    const imagen = this.plantillas.imagenBase64(
      intereses ? 'encabezadoInteresesD.jpg' : 'encabezado.jpg',
    );
    const opciones: OpcionesPdf = {
      formato: 'A4',
      horizontal: true,
      // SetMargins(8, 40, 15) y SetAutoPageBreak(TRUE, PDF_MARGIN_BOTTOM = 25).
      margenes: {
        top: '40.39mm',
        right: '15mm',
        bottom: '25mm',
        left: '8mm',
      },
      encabezadoHtml: encabezadoHtml(imagen),
      pieHtml: pieHtml(),
    };
    return this.cache.generar(declaracionId, html, opciones, cachear);
  }

  /** HTML completo (sin encabezado ni pie) de la vista que corresponda. */
  async generarHtml(
    servidorId: number,
    declaracionId: number,
  ): Promise<{ html: string; vista: VistaDeclaracion; intereses: boolean }> {
    // El nivel del cargo está en la declaración: se necesita antes de elegir la vista.
    const filas = await this.declaranet.query<{ nivel_cargo: string | null }>(
      'SELECT nivel_cargo FROM declaraciones WHERE id = :declaracionId AND servidor_publico_id = :servidorId AND deleted_at IS NULL',
      { type: QueryTypes.SELECT, replacements: { declaracionId, servidorId } },
    );
    if (filas.length === 0)
      throw new NotFoundException('Declaración no encontrada');
    const vista = elegirVista(
      filas[0].nivel_cargo ?? (await this.nivelDelServidor(servidorId)),
    );
    const { nodos, arboles } = this.compilar(vista);

    const arbolDeclaracion = unirArboles(
      structuredClone(arboles['declaracion']),
      arbolAclaraciones(),
    );
    const declaracion = await this.cargador.buscar(
      'Declaracion',
      { id: declaracionId, servidor_publico_id: servidorId },
      arbolDeclaracion,
    );
    const servidor = await this.cargador.buscar(
      'ServidorPublico',
      { id: servidorId },
      arboles['servidor'],
    );
    if (!declaracion || !servidor) {
      throw new NotFoundException('Declaración no encontrada');
    }

    const intereses =
      Number(declaracion.atributos['tipo_movimiento_id']) ===
      TIPO_MOVIMIENTO_INTERESES;

    const aclaraciones = armarAclaraciones(
      declaracion,
      await this.respaldoDeAclaraciones(declaracionId),
    );
    if (vista === 'indexc') {
      for (const clave of CLAVES_SOLO_COMPLETA) delete aclaraciones[clave];
    }

    const entregada = this.textoEstatus(declaracion) === 'Enviada';
    const html = renderizarNodos(nodos, {
      vars: {
        declaracion,
        servidor,
        aclaraciones,
        estatus: entregada
          ? ' - Declaración entregada.'
          : ' - Declaración pendiente de entregar.',
        estatusAclaracion: declaracion.atributos['fecha_envio_aclaracion']
          ? ' - Aclaración entregada.'
          : ' - Aclaración pendiente de entregar.',
      },
      sesion: { intereses },
    });
    return {
      html: documentoHtml(conservarSangrias(html), new Date().getFullYear()),
      vista,
      intereses,
    };
  }

  /** Sin nivel en la declaración se usa el del padrón (servidores_publicos.nivel_cargo). */
  private async nivelDelServidor(servidorId: number): Promise<string | null> {
    const filas = await this.principal.query<{ nivel_cargo: string | null }>(
      'SELECT nivel_cargo FROM servidores_publicos WHERE id = :servidorId',
      { type: QueryTypes.SELECT, replacements: { servidorId } },
    );
    return filas[0]?.nivel_cargo ?? null;
  }

  private textoEstatus(declaracion: Modelo): string {
    const e = declaracion.relaciones.get('estatus_declaracion') as
      Modelo | null | undefined;
    const estatus = e?.atributos['estatus'];
    return typeof estatus === 'string' ? estatus : '';
  }

  /**
   * Los datos viejos guardaron algunas aclaraciones con el id de la declaración en
   * lugar del id del registro. Se toman solo si ese id no pertenece a ningún registro
   * de la tabla del tipo (si pertenece, sería la aclaración de otra declaración).
   * La primera por tipo.
   */
  private async respaldoDeAclaraciones(
    declaracionId: number,
  ): Promise<Map<string, string | null>> {
    const reemplazos: Record<string, unknown> = { declaracionId };
    const condiciones: string[] = [];
    for (const [i, tipo] of [
      ...new Set(
        SECCIONES_ACLARACION.flatMap((s) => (s.respaldo ? [s.respaldo] : [])),
      ),
    ].entries()) {
      const meta = CATALOGO[tipo.replace(/^App\\/, '')];
      if (!meta) continue;
      reemplazos[`t${i}`] = tipo;
      condiciones.push(
        `(a.aclaracionable_type = :t${i} AND NOT EXISTS (SELECT 1 FROM \`${meta.tabla}\` h WHERE h.\`${meta.pk}\` = a.aclaracionable_id))`,
      );
    }
    const filas = await this.declaranet.query<{
      aclaracionable_type: string;
      observaciones: string | null;
    }>(
      `SELECT a.aclaracionable_type, a.observaciones FROM aclaraciones a WHERE a.aclaracionable_id = :declaracionId AND a.deleted_at IS NULL AND (${condiciones.join(' OR ')}) ORDER BY a.id`,
      { type: QueryTypes.SELECT, replacements: reemplazos },
    );
    const mapa = new Map<string, string | null>();
    for (const f of filas) {
      if (!mapa.has(f.aclaracionable_type)) {
        mapa.set(f.aclaracionable_type, f.observaciones);
      }
    }
    return mapa;
  }

  private compilar(vista: VistaDeclaracion) {
    let compilada = this.compiladas.get(vista);
    if (!compilada) {
      const nodos = compilarBlade(
        this.plantillas.cargar(`declaracion/${vista}.blade`),
      );
      compilada = {
        nodos,
        arboles: relacionesUsadas(nodos, {
          declaracion: 'Declaracion',
          servidor: 'ServidorPublico',
        }),
      };
      this.compiladas.set(vista, compilada);
    }
    return compilada;
  }
}
