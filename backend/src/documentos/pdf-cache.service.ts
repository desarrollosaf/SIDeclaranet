import { Injectable, Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import { readdir, readFile, unlink } from 'fs/promises';
import * as path from 'path';
import { ArchivosService } from './archivos.service';
import { GeneradorPdfService } from './generador-pdf.service';
import { OpcionesPdf } from './pdf.service';

const SUBCARPETA = 'pdf-cache';

// Súbela cuando cambie el motor de PDF (pdf.service / Chromium) de forma que afecte el
// resultado pero NO al HTML ni a las opciones; así se invalidan los PDF ya guardados. Los
// cambios de plantilla o estilos ya viajan dentro del HTML, así que se invalidan solos.
const VERSION_MOTOR = '1';

/**
 * Caché en disco del PDF de la declaración. La clave es el hash del HTML y las opciones
 * de render, así que cualquier cambio que afecte al PDF (incluida una aclaración) produce
 * otro HTML y, por tanto, se vuelve a generar. En caso contrario se sirve el archivo
 * guardado sin volver a usar Chromium.
 */
@Injectable()
export class PdfCacheService {
  private readonly logger = new Logger(PdfCacheService.name);
  // Una sola generación por (declaración + versión) en curso, para no armar el mismo
  // PDF varias veces cuando llegan varias peticiones a la vez.
  private readonly enCurso = new Map<string, Promise<Buffer>>();

  constructor(
    private readonly archivos: ArchivosService,
    private readonly pdf: GeneradorPdfService,
  ) {}

  /**
   * Devuelve el PDF del HTML dado. Con `cachear` en true lo guarda y, en las siguientes
   * peticiones con el mismo contenido, lo sirve desde disco. Con `cachear` en false
   * (p. ej. una declaración aún editable) lo genera siempre sin tocar la caché.
   */
  async generar(
    declaracionId: number,
    html: string,
    opciones: OpcionesPdf,
    cachear: boolean,
  ): Promise<Buffer> {
    if (!cachear) return this.pdf.generar(html, opciones);

    const version = this.calcularVersion(html, opciones);
    const nombre = `${version}.pdf`;
    const ruta = `${SUBCARPETA}/${declaracionId}/${nombre}`;

    const guardado = await this.leer(ruta);
    if (guardado) return guardado;

    const clave = `${declaracionId}:${version}`;
    let pendiente = this.enCurso.get(clave);
    if (!pendiente) {
      pendiente = this.generarYGuardar(
        declaracionId,
        nombre,
        html,
        opciones,
      ).finally(() => this.enCurso.delete(clave));
      this.enCurso.set(clave, pendiente);
    }
    return pendiente;
  }

  private calcularVersion(html: string, opciones: OpcionesPdf): string {
    return createHash('sha256')
      .update(VERSION_MOTOR)
      .update('\u0000')
      // El motor activo (chromium/pdfkit) forma parte de la clave: al cambiarlo se
      // invalidan los PDF guardados, porque el resultado puede diferir.
      .update(this.pdf.motorActivo())
      .update('\u0000')
      .update(html)
      .update('\u0000')
      .update(JSON.stringify(opciones))
      .digest('hex')
      .slice(0, 32);
  }

  private async generarYGuardar(
    declaracionId: number,
    nombre: string,
    html: string,
    opciones: OpcionesPdf,
  ): Promise<Buffer> {
    const buffer = await this.pdf.generar(html, opciones);
    try {
      await this.archivos.guardar(
        `${SUBCARPETA}/${declaracionId}`,
        nombre,
        buffer,
      );
      await this.limpiarViejos(declaracionId, nombre);
    } catch (error) {
      // Si no se pudo guardar, igual devolvemos el PDF ya generado.
      this.logger.warn(`No se pudo guardar el PDF en caché: ${String(error)}`);
    }
    return buffer;
  }

  private async leer(ruta: string): Promise<Buffer | null> {
    const completa = this.archivos.resolverRuta(ruta);
    if (!completa) return null;
    try {
      return await readFile(completa);
    } catch {
      return null;
    }
  }

  // Borra versiones anteriores del mismo PDF; quedan obsoletas al cambiar el contenido.
  private async limpiarViejos(
    declaracionId: number,
    vigente: string,
  ): Promise<void> {
    const dir = this.archivos.resolverRuta(`${SUBCARPETA}/${declaracionId}`);
    if (!dir) return;
    let entradas: string[];
    try {
      entradas = await readdir(dir);
    } catch {
      return;
    }
    await Promise.all(
      entradas
        .filter((n) => n !== vigente && n.endsWith('.pdf'))
        .map((n) => unlink(path.join(dir, n)).catch(() => undefined)),
    );
  }
}
