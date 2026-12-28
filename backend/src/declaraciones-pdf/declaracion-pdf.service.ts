import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/sequelize';
import { createHash } from 'crypto';
import { QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { ocultarCorreos } from '../common/correos';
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

// Súbela cuando cambie algo que afecte el PDF y NO viaje en el sello: el motor del blade,
// los manejadores, el catálogo eloquent o conservarSangrias. Los cambios de plantilla/
// estilos SÍ entran solos (el sello incluye el hash de index/indexc.blade.html), y la
// aclaración, el motor y el año también. Al subirla se invalidan los PDF ya guardados.
const VERSION_VISTA = '4';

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
  private readonly logger = new Logger(DeclaracionPdfService.name);
  private readonly compiladas = new Map<
    VistaDeclaracion,
    { nodos: Nodo[]; arboles: Record<string, Arbol> }
  >();
  // Hash de las plantillas index/indexc.blade.html; se calcula una vez (cambia al reiniciar
  // tras editar la plantilla), y entra en el sello para invalidar los PDF guardados.
  private selloPlantillas?: string;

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
    // Atajo para las enviadas: si el PDF guardado sigue vigente (mismo sello), se sirve sin
    // rearmar el HTML (que son ~119 consultas). El sello se recalcula con una consulta chica.
    let sello: string | undefined;
    if (cachear) {
      sello = await this.calcularSello(servidorId, declaracionId);
      if (sello) {
        const guardado = await this.cache.servirPorSello(declaracionId, sello);
        if (guardado) return guardado;
      }
    }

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
      imagenEncabezado: imagen,
      pieHtml: pieHtml(),
    };
    return this.cache.generar(declaracionId, html, opciones, cachear, sello);
  }

  /**
   * "Sello" barato de una declaración enviada: cambia cuando cambiaría el PDF, sin armar el
   * HTML. Con una sola consulta a la declaración toma lo que puede variar el contenido y lo
   * combina con el motor activo, el año y el hash de las plantillas. Incluye `updated_at` de
   * la declaración, que se mueve al enviar, al enviar una aclaración y también al GUARDAR una
   * aclaración en borrador (AclaracionesService la "toca"), para que el PDF guardado también
   * refleje los borradores, como el sistema anterior. Devuelve undefined si la declaración no
   * existe o no es del servidor (ese caso lo resuelve el camino normal, que lanza NotFound).
   */
  private async calcularSello(
    servidorId: number,
    declaracionId: number,
  ): Promise<string | undefined> {
    const filas = await this.declaranet.query<{
      nivel_cargo: string | null;
      fecha_envio: Date | string | null;
      fecha_envio_aclaracion: Date | string | null;
      updated_at: Date | string | null;
    }>(
      'SELECT nivel_cargo, fecha_envio, fecha_envio_aclaracion, updated_at FROM declaraciones WHERE id = :declaracionId AND servidor_publico_id = :servidorId AND deleted_at IS NULL',
      { type: QueryTypes.SELECT, replacements: { declaracionId, servidorId } },
    );
    const fila = filas[0];
    if (!fila) return undefined;
    return createHash('sha256')
      .update(VERSION_VISTA)
      .update('\u0000')
      .update(this.cache.motorActivo())
      .update('\u0000')
      .update(this.hashPlantillas())
      .update('\u0000')
      .update(String(fila.nivel_cargo ?? ''))
      .update('\u0000')
      .update(String(new Date().getFullYear()))
      .update('\u0000')
      .update(String(fila.fecha_envio ?? ''))
      .update('\u0000')
      .update(String(fila.fecha_envio_aclaracion ?? ''))
      .update('\u0000')
      .update(String(fila.updated_at ?? ''))
      .digest('hex')
      .slice(0, 32);
  }

  /** Hash de las dos plantillas del PDF (se calcula una vez; cubre cambios de plantilla). */
  private hashPlantillas(): string {
    if (this.selloPlantillas === undefined) {
      this.selloPlantillas = createHash('sha256')
        .update(this.plantillas.cargar('declaracion/index.blade'))
        .update('\u0000')
        .update(this.plantillas.cargar('declaracion/indexc.blade'))
        .digest('hex')
        .slice(0, 16);
    }
    return this.selloPlantillas;
  }

  /**
   * Arma y guarda el PDF en caché en segundo plano, tras enviar la declaración o una
   * aclaración. No se debe esperar: el envío no debe tardar ni fallar por esto. Nunca
   * lanza; si algo falla, el PDF se arma igual en la primera apertura (como hoy). La fila
   * de GeneradorPdfService/PdfService limita cuántos se dibujan a la vez en un pico.
   */
  async precalentarCache(
    servidorId: number,
    declaracionId: number,
  ): Promise<void> {
    try {
      await this.generar(servidorId, declaracionId, true);
      this.logger.log(
        `PDF de la declaración ${declaracionId} guardado tras el envío`,
      );
    } catch (error) {
      this.logger.warn(
        `No se pudo pre-generar el PDF de la declaración ${declaracionId}: ${ocultarCorreos(String(error))}`,
      );
    }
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
    // El estatus se lee aquí (textoEstatus) y la plantilla reducida no lo menciona: sin esto no se
    // cargaría y toda reducida saldría como «pendiente de entregar».
    arbolDeclaracion['estatus_declaracion'] ??= {};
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
   * lugar del id del registro. Se dejan fuera si ese id es también de un registro de otra
   * declaración que envió aclaraciones, o si son posteriores al envío de esta: serían suyas.
   * La primera por tipo.
   */
  private async respaldoDeAclaraciones(
    declaracionId: number,
  ): Promise<Map<string, string | null>> {
    const reemplazos: Record<string, unknown> = { declaracionId };
    const condiciones: string[] = [];
    const conRespaldo = SECCIONES_ACLARACION.filter((s) => s.respaldo);
    for (const [i, { respaldo, relacion }] of conRespaldo.entries()) {
      const rel = CATALOGO['Declaracion'].relaciones[relacion ?? ''];
      const meta = rel && CATALOGO[rel.destino];
      if (!meta) continue;
      reemplazos[`t${i}`] = respaldo;
      const esDeDeclaracion = rel.tipoColumna
        ? ` AND h.\`${rel.tipoColumna}\` = 'App\\\\Declaracion'`
        : '';
      condiciones.push(
        `(a.aclaracionable_type = :t${i} AND NOT EXISTS (SELECT 1 FROM \`${meta.tabla}\` h JOIN declaraciones o ON o.id = h.\`${rel.claveDestino}\`${esDeDeclaracion} WHERE h.\`${meta.pk}\` = a.aclaracionable_id AND o.id <> d.id AND (o.fecha_envio_aclaracion IS NOT NULL OR DATE(a.created_at) > DATE(d.fecha_envio_aclaracion))))`,
      );
    }
    const filas = await this.declaranet.query<{
      aclaracionable_type: string;
      observaciones: string | null;
    }>(
      `SELECT a.aclaracionable_type, a.observaciones FROM aclaraciones a JOIN declaraciones d ON d.id = a.aclaracionable_id WHERE a.aclaracionable_id = :declaracionId AND a.deleted_at IS NULL AND (${condiciones.join(' OR ')}) ORDER BY a.id`,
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
