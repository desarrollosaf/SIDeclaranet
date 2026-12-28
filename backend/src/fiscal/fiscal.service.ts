import {
  BadRequestException,
  Injectable,
  StreamableFile,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/sequelize';
import { randomUUID } from 'crypto';
import type { ArchivoSubido } from '../common/archivo-subido';
import { DocumentoSat } from '../database/models/documento-sat.model';
import { TurnosDeclaracionService } from '../declaracion/turnos-declaracion.service';
import { ArchivosService } from '../documentos/archivos.service';
import { contentTypeDe } from '../documentos/respuestas';
import { validarPdf } from '../documentos/validar-pdf';

// Misma subcarpeta que el sistema anterior (storage/app/documentosat): los archivos
// viejos se copian a <ARCHIVOS_DIR>/documentosat y siguen funcionando.
export const CARPETA_FISCAL = 'documentosat';
export const MENSAJE_FALTA_ACUSE =
  'Adjunte el acuse de la declaración fiscal en PDF';
// Lo que el navegador puede mostrar dentro de la página; lo demás se descarga.
const TIPOS_EN_LINEA = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
];

export interface DeclaracionFiscal {
  requiereCargarEvidencia: boolean | null;
  tieneArchivo: boolean;
  /** Está obligado y adjuntó un acuse, pero el archivo ya no está en disco. */
  archivoPerdido: boolean;
}

@Injectable()
export class FiscalService {
  constructor(
    @InjectModel(DocumentoSat, 'declaranet')
    private readonly documentoModel: typeof DocumentoSat,
    private readonly archivos: ArchivosService,
    private readonly config: ConfigService,
    private readonly turnos: TurnosDeclaracionService,
  ) {}

  private buscar(declaracionId: number) {
    return this.documentoModel.findOne({
      where: { declaracionId },
      order: [['id', 'ASC']],
    });
  }

  async obtener(declaracionId: number): Promise<DeclaracionFiscal> {
    const documento = await this.buscar(declaracionId);
    const tieneArchivo = await this.archivos.existe(documento?.ruta);
    return {
      requiereCargarEvidencia:
        documento?.requiereCargarEvidencia == null
          ? null
          : Boolean(documento.requiereCargarEvidencia),
      tieneArchivo,
      archivoPerdido: Boolean(
        documento?.requiereCargarEvidencia && documento.ruta && !tieneArchivo,
      ),
    };
  }

  /** Sección capturada: hay respuesta y, si está obligado, el acuse existe. */
  async capturada(declaracionId: number): Promise<boolean> {
    const documento = await this.buscar(declaracionId);
    if (!documento) return false;
    if (!documento.requiereCargarEvidencia) return true;
    return this.archivos.existe(documento.ruta);
  }

  guardar(
    declaracionId: number,
    requiereCargarEvidencia: boolean,
    archivo: ArchivoSubido | undefined,
  ): Promise<DeclaracionFiscal> {
    return this.turnos.enTurno(declaracionId, () =>
      this.guardarEnTurno(declaracionId, requiereCargarEvidencia, archivo),
    );
  }

  private async guardarEnTurno(
    declaracionId: number,
    requiereCargarEvidencia: boolean,
    archivo: ArchivoSubido | undefined,
  ): Promise<DeclaracionFiscal> {
    const documento = await this.buscar(declaracionId);
    const rutaAnterior = documento?.ruta ?? null;
    let ruta: string | null = null;

    if (requiereCargarEvidencia) {
      if (archivo) {
        validarPdf(archivo, this.maxMb);
        ruta = await this.archivos.guardar(
          CARPETA_FISCAL,
          `${randomUUID()}.pdf`,
          archivo.buffer,
        );
      } else if (await this.archivos.existe(rutaAnterior)) {
        ruta = rutaAnterior;
      } else {
        throw new BadRequestException(MENSAJE_FALTA_ACUSE);
      }
    }

    if (documento) {
      await documento.update({ requiereCargarEvidencia, ruta });
    } else {
      await this.documentoModel.create({
        declaracionId,
        requiereCargarEvidencia,
        ruta,
      });
    }
    // El archivo anterior se borra solo después de guardar el nuevo registro.
    if (rutaAnterior && rutaAnterior !== ruta) {
      await this.archivos.eliminar(rutaAnterior);
    }
    return {
      requiereCargarEvidencia,
      tieneArchivo: ruta !== null,
      archivoPerdido: false,
    };
  }

  async descargar(declaracionId: number): Promise<StreamableFile> {
    const documento = await this.buscar(declaracionId);
    const tipo = contentTypeDe(documento?.ruta ?? '');
    return this.archivos.descargar(
      documento?.ruta,
      TIPOS_EN_LINEA.includes(tipo) ? 'inline' : 'attachment',
    );
  }

  private get maxMb(): number {
    return this.config.get<number>('archivos.maxMb') ?? 5;
  }
}
