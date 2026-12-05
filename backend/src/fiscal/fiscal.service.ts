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
import { ArchivosService } from '../documentos/archivos.service';
import { validarPdf } from '../documentos/validar-pdf';

// Misma subcarpeta que el sistema anterior (storage/app/documentosat): los archivos
// viejos se copian a <ARCHIVOS_DIR>/documentosat y siguen funcionando.
export const CARPETA_FISCAL = 'documentosat';
export const MENSAJE_FALTA_ACUSE =
  'Adjunte el acuse de la declaración fiscal en PDF';

export interface DeclaracionFiscal {
  requiereCargarEvidencia: boolean | null;
  tieneArchivo: boolean;
}

@Injectable()
export class FiscalService {
  constructor(
    @InjectModel(DocumentoSat, 'declaranet')
    private readonly documentoModel: typeof DocumentoSat,
    private readonly archivos: ArchivosService,
    private readonly config: ConfigService,
  ) {}

  private buscar(declaracionId: number) {
    return this.documentoModel.findOne({
      where: { declaracionId },
      order: [['id', 'ASC']],
    });
  }

  async obtener(declaracionId: number): Promise<DeclaracionFiscal> {
    const documento = await this.buscar(declaracionId);
    return {
      requiereCargarEvidencia:
        documento?.requiereCargarEvidencia == null
          ? null
          : Boolean(documento.requiereCargarEvidencia),
      tieneArchivo: await this.archivos.existe(documento?.ruta),
    };
  }

  /** Sección capturada: hay respuesta y, si está obligado, el acuse existe. */
  async capturada(declaracionId: number): Promise<boolean> {
    const documento = await this.buscar(declaracionId);
    if (!documento) return false;
    if (!documento.requiereCargarEvidencia) return true;
    return this.archivos.existe(documento.ruta);
  }

  async guardar(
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
    return { requiereCargarEvidencia, tieneArchivo: ruta !== null };
  }

  async descargar(declaracionId: number): Promise<StreamableFile> {
    const documento = await this.buscar(declaracionId);
    return this.archivos.descargar(documento?.ruta, 'inline');
  }

  private get maxMb(): number {
    return this.config.get<number>('archivos.maxMb') ?? 10;
  }
}
