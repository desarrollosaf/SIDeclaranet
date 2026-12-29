import { Injectable, NotFoundException, StreamableFile } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { Aclaracion } from '../database/models/aclaracion.model';
import { DocumentoSatAclaracion } from '../database/models/documento-sat-aclaracion.model';
import { DocumentoSat } from '../database/models/documento-sat.model';
import { ArchivosService } from '../documentos/archivos.service';

/** Fila de `api/faltantes/fiscal`: mismas llaves que el sistema anterior. */
export interface FaltanteFiscal {
  servidor_publico: string;
  cargo: string | null;
  declaracion: number;
  obligado: number | null;
  movimiento: string | null;
  fecha_envio: string | null;
  ruta: string | null;
}

/** Lo que el Declaranet anterior entregaba a servidores-publicos y SIMCG (ApiMCGContoller). */
@Injectable()
export class ApiExternaService {
  constructor(
    @InjectModel(DocumentoSat, 'declaranet')
    private readonly documentoModel: typeof DocumentoSat,
    @InjectModel(Aclaracion, 'declaranet')
    private readonly aclaracionModel: typeof Aclaracion,
    @InjectModel(DocumentoSatAclaracion, 'declaranet')
    private readonly documentoAclaracionModel: typeof DocumentoSatAclaracion,
    @InjectConnection('declaranet') private readonly declaranet: Sequelize,
    @InjectConnection() private readonly principal: Sequelize,
    private readonly archivos: ArchivosService,
  ) {}

  /** `api/get_file/{id}`: acuse fiscal por documento_sats.id. */
  async acuseFiscal(documentoSatId: number): Promise<StreamableFile> {
    const documento = await this.documentoModel.findByPk(documentoSatId);
    if (!documento) throw new NotFoundException('Documento no encontrado');
    return this.archivos.descargar(documento.ruta, 'inline');
  }

  /** `api/get_file/aclaracion/{id}`: PDF de la aclaración fiscal por aclaraciones.id. */
  async archivoAclaracion(aclaracionId: number): Promise<StreamableFile> {
    const aclaracion = await this.aclaracionModel.findByPk(aclaracionId);
    const documento = aclaracion
      ? await this.documentoAclaracionModel.findOne({
          where: { aclaracionId: aclaracion.id },
          order: [['id', 'ASC']],
        })
      : null;
    if (!documento) throw new NotFoundException('Documento no encontrado');
    return this.archivos.descargar(documento.ruta, 'inline');
  }

  /**
   * `api/faltantes/fiscal`: declaraciones de obligados que dijeron estar obligados a la
   * declaración fiscal pero cuyo acuse más reciente no existe en disco.
   */
  async faltantesFiscal(): Promise<FaltanteFiscal[]> {
    const filas = await this.declaranet.query<{
      ruta: string | null;
      declaracion: number;
      servidor_publico_id: number;
      obligado: number | null;
      fecha_envio: string | null;
      movimiento: string | null;
    }>(
      `SELECT ds.ruta, d.id AS declaracion, d.servidor_publico_id, d.obligado, d.fecha_envio,
              tm.valor AS movimiento
         FROM documento_sats ds
         JOIN declaraciones d ON d.id = ds.declaracion_id AND d.deleted_at IS NULL
         LEFT JOIN tipo_movimientos_mcg tm ON tm.id = d.tipo_movimiento_id
        WHERE ds.requiere_cargar_evidencia = 1 AND d.obligado = 1
          AND ds.id = (SELECT MAX(u.id) FROM documento_sats u WHERE u.declaracion_id = ds.declaracion_id)
        ORDER BY ds.id`,
      { type: QueryTypes.SELECT },
    );
    const faltan: typeof filas = [];
    for (const f of filas) {
      if (!(await this.archivos.existe(f.ruta))) faltan.push(f);
    }
    if (faltan.length === 0) return [];

    const ids = [...new Set(faltan.map((f) => Number(f.servidor_publico_id)))];
    const servidores = await this.principal.query<{
      id: number;
      nombre: string | null;
      primer_apellido: string | null;
      segundo_apellido: string | null;
      cargo: string | null;
    }>(
      'SELECT id, nombre, primer_apellido, segundo_apellido, cargo FROM servidores_publicos WHERE id IN (:ids)',
      { type: QueryTypes.SELECT, replacements: { ids } },
    );
    const porId = new Map(servidores.map((s) => [Number(s.id), s]));
    return faltan.map((f) => {
      const s = porId.get(Number(f.servidor_publico_id));
      return {
        // Mismo formato que el anterior: "NOMBRE APELLIDO  SEGUNDO".
        servidor_publico: s
          ? `${s.nombre ?? ''} ${s.primer_apellido ?? ''}  ${s.segundo_apellido ?? ''}`
          : '',
        cargo: s?.cargo ?? null,
        declaracion: Number(f.declaracion),
        obligado: f.obligado === null ? null : Number(f.obligado),
        movimiento: f.movimiento,
        fecha_envio: f.fecha_envio,
        ruta: f.ruta,
      };
    });
  }
}
