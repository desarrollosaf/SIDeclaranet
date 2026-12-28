import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { getConnectionToken } from '@nestjs/sequelize';
import { QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { ocultarCorreos } from '../common/correos';
import { AppModule } from '../app.module';
import { DeclaracionPdfService } from '../declaraciones-pdf/declaracion-pdf.service';
import { PdfCacheService } from './pdf-cache.service';

/**
 * Comando manual: arma y guarda en caché el PDF de las declaraciones ya enviadas que
 * todavía no lo tienen, de una en una y con una pausa entre cada una para no cargar al
 * servidor. No se corre solo; se ejecuta a mano cuando se decida.
 *
 *   node dist/documentos/precargar-pdfs.js [--forzar] [--limite=N] [--pausa-ms=MS]
 *
 *   --forzar      Rehace el PDF aunque ya haya uno guardado.
 *   --limite=N    Procesa como máximo N declaraciones (para probar de a poco).
 *   --pausa-ms=MS Milisegundos de espera entre una y otra (por defecto 250).
 */
interface FilaEnviada {
  id: number;
  servidor_publico_id: number;
}

function argNumero(bandera: string, porDefecto: number): number {
  const arg = process.argv.find((a) => a.startsWith(`${bandera}=`));
  if (!arg) return porDefecto;
  const valor = Number(arg.slice(bandera.length + 1));
  return Number.isFinite(valor) && valor >= 0 ? valor : porDefecto;
}

export async function precargarPdfs(): Promise<void> {
  const logger = new Logger('PrecargarPdfs');
  const forzar = process.argv.includes('--forzar');
  const limite = argNumero('--limite', Number.POSITIVE_INFINITY);
  const pausaMs = argNumero('--pausa-ms', 250);

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });
  try {
    const declaranet = app.get<Sequelize>(getConnectionToken('declaranet'));
    const pdf = app.get(DeclaracionPdfService);
    const cache = app.get(PdfCacheService);

    const enviadas = await declaranet.query<FilaEnviada>(
      `SELECT id, servidor_publico_id FROM declaraciones
        WHERE fecha_envio IS NOT NULL AND deleted_at IS NULL
        ORDER BY id`,
      { type: QueryTypes.SELECT },
    );
    logger.log(
      `Declaraciones enviadas: ${enviadas.length}` +
        (forzar ? ' (se rehará el PDF de todas)' : ''),
    );

    let hechas = 0;
    let saltadas = 0;
    let fallidas = 0;
    for (const fila of enviadas) {
      if (hechas >= limite) {
        logger.log(`Se alcanzó el límite de ${limite}; se detiene.`);
        break;
      }
      if (!forzar && (await cache.tieneGuardado(fila.id))) {
        saltadas++;
        continue;
      }
      try {
        await pdf.generar(fila.servidor_publico_id, fila.id, true);
        hechas++;
        logger.log(`[${hechas}] PDF guardado: declaración ${fila.id}`);
      } catch (error) {
        fallidas++;
        logger.warn(
          `Falló la declaración ${fila.id}: ${ocultarCorreos(String(error))}`,
        );
      }
      if (pausaMs > 0) {
        await new Promise((resolver) => setTimeout(resolver, pausaMs));
      }
    }

    logger.log(
      `Listo. Guardadas: ${hechas}, ya estaban: ${saltadas}, fallidas: ${fallidas}.`,
    );
  } finally {
    await app.close();
  }
}

// Solo corre si se invoca directamente (no al importarlo en una prueba).
if (require.main === module) {
  precargarPdfs().catch((error) => {
    const detalle =
      error instanceof Error ? (error.stack ?? error.message) : String(error);
    console.error(ocultarCorreos(detalle));
    process.exitCode = 1;
  });
}
