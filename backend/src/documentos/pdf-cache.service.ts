import { Injectable, Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import { readdir, readFile, unlink } from 'fs/promises';
import * as path from 'path';
import { ArchivosService } from './archivos.service';
import { GeneradorPdfService } from './generador-pdf.service';
import { OpcionesPdf } from './pdf.service';

const SUBCARPETA = 'pdf-cache';
// Metadato por declaración: apunta al PDF vigente y guarda el "sello" barato con el que se
// puede servir sin rearmar el HTML (el sello lo calcula DeclaracionPdfService).
const SIDECAR = 'vigente.json';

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

  /** Motor de PDF activo (chromium/pdfkit); entra en el sello de la caché rápida. */
  motorActivo(): 'chromium' | 'pdfkit' {
    return this.pdf.motorActivo();
  }

  /**
   * Devuelve el PDF del HTML dado. Con `cachear` en true lo guarda y, en las siguientes
   * peticiones con el mismo contenido, lo sirve desde disco. Con `cachear` en false
   * (p. ej. una declaración aún editable) lo genera siempre sin tocar la caché.
   *
   * Si se pasa `sello`, además deja un metadato (SIDECAR) que apunta al PDF vigente, para
   * que luego se pueda servir con `servirPorSello` sin volver a armar el HTML.
   */
  async generar(
    declaracionId: number,
    html: string,
    opciones: OpcionesPdf,
    cachear: boolean,
    sello?: string,
  ): Promise<Buffer> {
    if (!cachear) return this.pdf.generar(html, opciones);

    const version = this.calcularVersion(html, opciones);
    const nombre = `${version}.pdf`;
    const ruta = `${SUBCARPETA}/${declaracionId}/${nombre}`;

    const guardado = await this.leer(ruta);
    if (guardado) {
      if (sello) await this.escribirSidecar(declaracionId, nombre, sello);
      return guardado;
    }

    const clave = `${declaracionId}:${version}`;
    let pendiente = this.enCurso.get(clave);
    if (!pendiente) {
      pendiente = this.generarYGuardar(
        declaracionId,
        nombre,
        html,
        opciones,
        sello,
      ).finally(() => this.enCurso.delete(clave));
      this.enCurso.set(clave, pendiente);
    }
    return pendiente;
  }

  /**
   * Sirve el PDF vigente de la declaración SIN rearmar el HTML, cuando el sello guardado
   * coincide con el actual. Devuelve null si no hay metadato, el sello cambió o falta el
   * archivo; en ese caso el llamador arma el HTML y regenera (y reescribe el sidecar).
   */
  async servirPorSello(
    declaracionId: number,
    sello: string,
  ): Promise<Buffer | null> {
    const meta = await this.leerSidecar(declaracionId);
    if (!meta || meta.sello !== sello) return null;
    return this.leer(`${SUBCARPETA}/${declaracionId}/${meta.archivo}`);
  }

  /** True si ya hay al menos un PDF guardado para la declaración (lo usa el relleno). */
  async tieneGuardado(declaracionId: number): Promise<boolean> {
    const dir = this.archivos.resolverRuta(`${SUBCARPETA}/${declaracionId}`);
    if (!dir) return false;
    try {
      const entradas = await readdir(dir);
      return entradas.some((n) => n.endsWith('.pdf'));
    } catch {
      return false;
    }
  }

  private calcularVersion(html: string, opciones: OpcionesPdf): string {
    return (
      createHash('sha256')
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
        .slice(0, 32)
    );
  }

  private async generarYGuardar(
    declaracionId: number,
    nombre: string,
    html: string,
    opciones: OpcionesPdf,
    sello?: string,
  ): Promise<Buffer> {
    const buffer = await this.pdf.generar(html, opciones);
    try {
      await this.archivos.guardar(
        `${SUBCARPETA}/${declaracionId}`,
        nombre,
        buffer,
      );
      await this.limpiarViejos(declaracionId, nombre);
      if (sello) await this.escribirSidecar(declaracionId, nombre, sello);
    } catch (error) {
      // Si no se pudo guardar, igual devolvemos el PDF ya generado.
      this.logger.warn(`No se pudo guardar el PDF en caché: ${String(error)}`);
    }
    return buffer;
  }

  private async escribirSidecar(
    declaracionId: number,
    archivo: string,
    sello: string,
  ): Promise<void> {
    try {
      const contenido = JSON.stringify({ archivo, sello });
      await this.archivos.guardar(
        `${SUBCARPETA}/${declaracionId}`,
        SIDECAR,
        Buffer.from(contenido, 'utf8'),
      );
    } catch (error) {
      // El sidecar es solo un atajo; si no se pudo escribir, se sigue armando el HTML.
      this.logger.warn(
        `No se pudo escribir el metadato del PDF en caché: ${String(error)}`,
      );
    }
  }

  private async leerSidecar(
    declaracionId: number,
  ): Promise<{ archivo: string; sello: string } | null> {
    const datos = await this.leer(`${SUBCARPETA}/${declaracionId}/${SIDECAR}`);
    if (!datos) return null;
    try {
      const meta = JSON.parse(datos.toString('utf8')) as unknown;
      if (
        meta &&
        typeof meta === 'object' &&
        typeof (meta as { archivo?: unknown }).archivo === 'string' &&
        typeof (meta as { sello?: unknown }).sello === 'string'
      ) {
        return meta as { archivo: string; sello: string };
      }
      return null;
    } catch {
      return null;
    }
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
