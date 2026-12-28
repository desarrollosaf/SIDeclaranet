import {
  Injectable,
  Logger,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import puppeteer, { Browser } from 'puppeteer-core';
import { rutaChromium } from './chromium-path.util';

const PDF_MAX_SIMULTANEOS_DEFECTO = 2;
const PDF_MAX_COLA_DEFECTO = 20;

const MENSAJE_COLA_LLENA =
  'El sistema está generando otros documentos, intente de nuevo en un momento.';

// Entero > 0 de la variable de entorno dada, o el valor por defecto si no lo es.
function enteroPositivo(valor: string | undefined, defecto: number): number {
  const n = parseInt(valor ?? '', 10);
  return Number.isInteger(n) && n > 0 ? n : defecto;
}

// Entero >= 0 de la variable de entorno dada, o el valor por defecto si no lo es.
function enteroNoNegativo(valor: string | undefined, defecto: number): number {
  const n = parseInt(valor ?? '', 10);
  return Number.isInteger(n) && n >= 0 ? n : defecto;
}

// Chromium corre aislado (sandbox). Solo se apaga a propósito: en el contenedor de desarrollo,
// que corre como root, Chromium no arranca con él.
function argumentosChromium(): string[] {
  return process.env.PDF_CHROMIUM_SIN_SANDBOX === 'true'
    ? ['--no-sandbox', '--disable-setuid-sandbox']
    : [];
}

export interface OpcionesPdf {
  formato: 'letter' | 'A4';
  horizontal?: boolean;
  margenes?: { top: string; right: string; bottom: string; left: string };
  encabezadoHtml?: string;
  pieHtml?: string;
  /** Imagen del encabezado (data URI); la usa el motor sin navegador. */
  imagenEncabezado?: string;
}

@Injectable()
export class PdfService implements OnModuleDestroy {
  private readonly logger = new Logger(PdfService.name);
  private navegador: Browser | null = null;
  private lanzando: Promise<Browser> | null = null;

  // Semáforo simple: cuántos generar() corren a la vez y cuántos esperan en cola.
  private activos = 0;
  private readonly enEspera: Array<() => void> = [];

  // Navegador único y perezoso; se vuelve a lanzar si se desconectó.
  private async obtenerNavegador(): Promise<Browser> {
    if (this.navegador?.connected) return this.navegador;
    if (!this.lanzando) {
      this.lanzando = puppeteer
        .launch({
          executablePath: rutaChromium(),
          headless: true,
          args: argumentosChromium(),
        })
        .then((navegador) => {
          navegador.on('disconnected', () => {
            if (this.navegador === navegador) this.navegador = null;
          });
          this.navegador = navegador;
          return navegador;
        })
        .finally(() => {
          this.lanzando = null;
        });
    }
    return this.lanzando;
  }

  async generar(html: string, opciones: OpcionesPdf): Promise<Buffer> {
    await this.adquirirPermiso();
    try {
      return await this.generarSinLimite(html, opciones);
    } finally {
      this.liberarPermiso();
    }
  }

  // Espera su turno (o lanza 503 si la cola ya está llena) antes de generar.
  private adquirirPermiso(): Promise<void> {
    const maxSimultaneos = enteroPositivo(
      process.env.PDF_MAX_SIMULTANEOS,
      PDF_MAX_SIMULTANEOS_DEFECTO,
    );
    if (this.activos < maxSimultaneos) {
      this.activos++;
      return Promise.resolve();
    }
    const maxCola = enteroNoNegativo(
      process.env.PDF_MAX_COLA,
      PDF_MAX_COLA_DEFECTO,
    );
    if (maxCola > 0 && this.enEspera.length >= maxCola) {
      throw new ServiceUnavailableException(MENSAJE_COLA_LLENA);
    }
    return new Promise((resolver) => {
      this.enEspera.push(() => {
        this.activos++;
        resolver();
      });
    });
  }

  // Libera el permiso y deja pasar al siguiente en espera, si lo hay.
  private liberarPermiso(): void {
    this.activos--;
    const siguiente = this.enEspera.shift();
    if (siguiente) siguiente();
  }

  private async generarSinLimite(
    html: string,
    opciones: OpcionesPdf,
  ): Promise<Buffer> {
    const navegador = await this.obtenerNavegador();
    const pagina = await navegador.newPage();
    try {
      // Las plantillas no necesitan JS ni red: las imágenes van en data URI.
      await pagina.setJavaScriptEnabled(false);
      await pagina.setRequestInterception(true);
      pagina.on('request', (peticion) => {
        const url = peticion.url();
        if (url.startsWith('data:') || url === 'about:blank') {
          void peticion.continue();
        } else {
          void peticion.abort();
        }
      });
      await pagina.setContent(html, { waitUntil: 'load' });
      const conCabeceras = !!(opciones.encabezadoHtml || opciones.pieHtml);
      const pdf = await pagina.pdf({
        format: opciones.formato,
        landscape: opciones.horizontal ?? false,
        printBackground: true,
        margin: opciones.margenes,
        displayHeaderFooter: conCabeceras,
        headerTemplate: opciones.encabezadoHtml ?? '<span></span>',
        footerTemplate: opciones.pieHtml ?? '<span></span>',
      });
      return Buffer.from(pdf);
    } finally {
      await pagina.close().catch((error: unknown) => {
        this.logger.warn(`No se pudo cerrar la pestaña: ${String(error)}`);
      });
    }
  }

  async onModuleDestroy(): Promise<void> {
    const navegador = this.navegador;
    this.navegador = null;
    if (navegador) await navegador.close().catch(() => undefined);
  }
}
