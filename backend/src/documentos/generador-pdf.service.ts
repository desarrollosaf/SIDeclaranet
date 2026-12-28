import { Injectable, Logger } from '@nestjs/common';
import { MotorPdfService } from './motor-pdf.service';
import { OpcionesPdf, PdfService } from './pdf.service';

/**
 * Límite de concurrencia que ENCOLA (no rechaza): cuando hay más peticiones que
 * cupos, las demás esperan su turno en vez de recibir un error. pdfkit dibuja en el
 * hilo principal (CPU-bound), así que correr muchas a la vez solo bloquea el event
 * loop; con un cupo pequeño se procesan de forma ordenada y el resto aguarda en fila.
 */
class Semaforo {
  private enUso = 0;
  private readonly cola: Array<() => void> = [];
  constructor(private readonly max: number) {}

  async adquirir(): Promise<void> {
    if (this.enUso < this.max) {
      this.enUso++;
      return;
    }
    // En fila: el cupo se le transfiere cuando alguien libera (no se vuelve a contar).
    await new Promise<void>((continuar) => this.cola.push(continuar));
  }

  liberar(): void {
    const siguiente = this.cola.shift();
    if (siguiente)
      siguiente(); // transfiere el cupo al que esperaba (enUso no cambia)
    else this.enUso--;
  }

  get enEspera(): number {
    return this.cola.length;
  }
}

function cupoPdfkit(): number {
  const valor = parseInt(process.env.PDF_PDFKIT_SIMULTANEOS ?? '', 10);
  return Number.isInteger(valor) && valor > 0 ? valor : 2;
}

/**
 * Elige el motor del PDF de la declaración. Por defecto usa Chromium (PdfService),
 * el motor probado en producción. Con PDF_MOTOR=pdfkit usa el motor sin navegador
 * (MotorPdfService) y, si este falla por cualquier motivo, recae en Chromium para
 * no dejar al usuario sin documento. Así el motor nuevo puede activarse y verse en
 * un entorno sin arriesgar el camino actual.
 */
@Injectable()
export class GeneradorPdfService {
  private readonly logger = new Logger(GeneradorPdfService.name);
  // Encola las generaciones de pdfkit para no saturar el hilo principal; quien
  // llega de más espera, no recibe error.
  private readonly semaforoPdfkit = new Semaforo(cupoPdfkit());

  constructor(
    private readonly chromium: PdfService,
    private readonly motor: MotorPdfService,
  ) {}

  /** Motor activo según la variable de entorno; 'chromium' por defecto. */
  motorActivo(): 'chromium' | 'pdfkit' {
    return (process.env.PDF_MOTOR ?? '').toLowerCase() === 'pdfkit'
      ? 'pdfkit'
      : 'chromium';
  }

  /** Peticiones de pdfkit esperando turno (para métricas/pruebas). */
  enEsperaPdfkit(): number {
    return this.semaforoPdfkit.enEspera;
  }

  async generar(html: string, opciones: OpcionesPdf): Promise<Buffer> {
    if (this.motorActivo() === 'pdfkit') {
      await this.semaforoPdfkit.adquirir();
      try {
        return await this.motor.generar(html, opciones.imagenEncabezado);
      } catch (error) {
        this.logger.warn(
          `El motor pdfkit falló, se usa Chromium de respaldo: ${String(error)}`,
        );
      } finally {
        this.semaforoPdfkit.liberar();
      }
    }
    return this.chromium.generar(html, opciones);
  }
}
