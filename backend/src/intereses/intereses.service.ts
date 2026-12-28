import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Op, QueryTypes, Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { hoyMexico } from '../common/fechas';
import { Declaracion } from '../database/models/declaracion.model';
import { EstatusDeclaracion } from '../database/models/estatus-declaracion.model';
import { FolioIntereses } from '../database/models/folio-intereses.model';
import { ESTATUS, TIPO_MOVIMIENTO } from '../declaracion/constantes';
import {
  DeclaracionAccesoService,
  estaEnviada,
} from '../declaracion/declaracion-acceso.service';

// Días que una declaración de intereses enviada sigue en la lista (como el sistema anterior).
export const DIAS_INTERESES_VISIBLES = 36;
const MS_POR_DIA = 24 * 60 * 60 * 1000;
// Candado con nombre de MySQL: funciona con las tablas MyISAM (sin bloqueo de filas).
const CANDADO_FOLIO = 'declaranet_folios_intereses';
const SEGUNDOS_CANDADO = 10;

// Columnas que no se copian de la última declaración al iniciar la de intereses.
const NO_SE_COPIAN = new Set([
  'id',
  'tipo_movimiento_id',
  'fecha_declaracion',
  'estatus_declaracion_id',
  'fecha_envio',
  'hora_envio',
  'fecha_envio_aclaracion',
  'motivo_no_obligado_id',
  'observaciones',
  'enviado',
  'created_at',
  'updated_at',
  'deleted_at',
]);

export const MENSAJE_SIN_DECLARACION_PREVIA =
  'Para presentar la declaración de intereses necesita una declaración patrimonial previa';
export const MENSAJE_INTERESES_PENDIENTE =
  'Ya tiene una declaración de intereses sin enviar';

export interface DeclaracionIntereses {
  id: number;
  folio: number | null;
  estatusId: number;
  estatus: string;
  fechaDeclaracion: string | null;
  fechaEnvio: string | null;
  editable: boolean;
}

@Injectable()
export class InteresesService {
  private columnas: string[] | null = null;

  constructor(
    private readonly acceso: DeclaracionAccesoService,
    @InjectModel(Declaracion, 'declaranet')
    private readonly declaracionModel: typeof Declaracion,
    @InjectModel(EstatusDeclaracion, 'declaranet')
    private readonly estatusModel: typeof EstatusDeclaracion,
    @InjectModel(FolioIntereses, 'declaranet')
    private readonly folioModel: typeof FolioIntereses,
    @InjectConnection('declaranet') private readonly declaranet: Sequelize,
  ) {}

  /** Pendientes y enviadas en los últimos 36 días, como "/home/intereses" del sistema anterior. */
  async listar(
    userId: number,
    ahora: Date = new Date(),
  ): Promise<DeclaracionIntereses[]> {
    const servidorId = await this.acceso.servidorDeUsuario(userId);
    const desde = new Date(
      ahora.getTime() - DIAS_INTERESES_VISIBLES * MS_POR_DIA,
    );
    const declaraciones = await this.declaracionModel.findAll({
      where: {
        servidorPublicoId: servidorId,
        tipoMovimientoId: TIPO_MOVIMIENTO.INTERESES,
        [Op.or]: [
          { fechaEnvio: null },
          {
            estatusDeclaracionId: ESTATUS.ENVIADA,
            updatedAt: { [Op.between]: [desde, ahora] },
          },
        ],
      },
      order: [['updatedAt', 'DESC']],
    });
    if (declaraciones.length === 0) return [];
    const [estatus, folios] = await Promise.all([
      this.estatusModel.findAll(),
      this.folioModel.findAll({
        where: { declaracionId: declaraciones.map((d) => d.id) },
      }),
    ]);
    const nombreEstatus = new Map(estatus.map((e) => [e.id, e.estatus]));
    const folioDe = new Map(
      folios.map((f) => [Number(f.declaracionId), f.folio]),
    );
    return declaraciones.map((d) => ({
      id: d.id,
      folio: folioDe.get(Number(d.id)) ?? null,
      estatusId: d.estatusDeclaracionId ?? 0,
      estatus: nombreEstatus.get(d.estatusDeclaracionId ?? 0) ?? '',
      fechaDeclaracion: d.fechaDeclaracion,
      fechaEnvio: d.fechaEnvio,
      editable: !estaEnviada(d),
    }));
  }

  /**
   * Inicia una declaración de intereses: copia los datos de la última declaración del
   * servidor (como el sistema anterior) y le asigna el siguiente folio bajo un candado,
   * para que dos solicitudes a la vez no repitan folio.
   */
  async iniciar(userId: number): Promise<{ id: number; folio: number }> {
    const servidorId = await this.acceso.servidorDeUsuario(userId);
    await this.exigirSinPendiente(servidorId);

    const ultima = await this.declaracionModel.findOne({
      where: { servidorPublicoId: servidorId },
      order: [['id', 'DESC']],
    });
    if (!ultima) throw new BadRequestException(MENSAJE_SIN_DECLARACION_PREVIA);

    const columnas = await this.columnasQueSeCopian();
    return this.declaranet.transaction(async (transaction) => {
      await this.tomarCandado(transaction);
      try {
        // Otra solicitud pudo crearla mientras se esperaba el candado.
        await this.exigirSinPendiente(servidorId, transaction);
        const id = await this.copiar(ultima.id, columnas, transaction);
        const [fila] = await this.declaranet.query<{ maximo: number | null }>(
          'SELECT MAX(folio) AS maximo FROM folios_intereses',
          { type: QueryTypes.SELECT, transaction },
        );
        const folio = Number(fila?.maximo ?? 0) + 1;
        await this.folioModel.create(
          { declaracionId: id, folio },
          { transaction },
        );
        return { id, folio };
      } finally {
        await this.declaranet.query('SELECT RELEASE_LOCK(:nombre)', {
          type: QueryTypes.SELECT,
          replacements: { nombre: CANDADO_FOLIO },
          transaction,
        });
      }
    });
  }

  private async exigirSinPendiente(
    servidorId: number,
    transaction?: Transaction,
  ): Promise<void> {
    const pendiente = await this.declaracionModel.findOne({
      where: {
        servidorPublicoId: servidorId,
        tipoMovimientoId: TIPO_MOVIMIENTO.INTERESES,
        fechaEnvio: null,
      },
      transaction,
    });
    if (pendiente) throw new ConflictException(MENSAJE_INTERESES_PENDIENTE);
  }

  private async tomarCandado(transaction: Transaction): Promise<void> {
    const [fila] = await this.declaranet.query<{ tomado: number | null }>(
      'SELECT GET_LOCK(:nombre, :segundos) AS tomado',
      {
        type: QueryTypes.SELECT,
        replacements: { nombre: CANDADO_FOLIO, segundos: SEGUNDOS_CANDADO },
        transaction,
      },
    );
    if (Number(fila?.tomado) !== 1) {
      throw new ConflictException('Intente de nuevo en unos segundos');
    }
  }

  /** INSERT ... SELECT de la última declaración con los valores propios de la de intereses. */
  private async copiar(
    origenId: number,
    columnas: string[],
    transaction: Transaction,
  ): Promise<number> {
    const lista = columnas.map((c) => `\`${c}\``).join(', ');
    const [id] = await this.declaranet.query(
      `INSERT INTO declaraciones (${lista}, tipo_movimiento_id, fecha_declaracion, estatus_declaracion_id, created_at, updated_at)
       SELECT ${lista}, :tipo, :fecha, :estatus, NOW(), NOW() FROM declaraciones WHERE id = :origenId`,
      {
        type: QueryTypes.INSERT,
        replacements: {
          tipo: TIPO_MOVIMIENTO.INTERESES,
          fecha: hoyMexico(),
          estatus: ESTATUS.INICIADA,
          origenId,
        },
        transaction,
      },
    );
    return Number(id);
  }

  /** Columnas reales de `declaraciones` (la tabla tiene columnas creadas a mano). */
  private async columnasQueSeCopian(): Promise<string[]> {
    if (!this.columnas) {
      const tabla = await this.declaranet
        .getQueryInterface()
        .describeTable('declaraciones');
      this.columnas = Object.keys(tabla).filter((c) => !NO_SE_COPIAN.has(c));
    }
    return this.columnas;
  }
}
