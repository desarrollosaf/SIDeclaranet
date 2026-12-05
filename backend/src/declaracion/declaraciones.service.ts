import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import {
  AclaracionesService,
  EstadoAclaracion,
} from '../aclaraciones/aclaraciones.service';
import { Declaracion } from '../database/models/declaracion.model';
import { EstatusDeclaracion } from '../database/models/estatus-declaracion.model';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import { TipoMovimiento } from '../database/models/tipo-movimiento.model';
import { ESTATUS, TIPO_MOVIMIENTO } from './constantes';
import {
  DeclaracionAccesoService,
  estaEnviada,
} from './declaracion-acceso.service';
import {
  antesDeFechaLimite,
  textoFechaLimite,
} from './fecha-limite-modificacion';
import { VersionDeclaracion, versionDeclaracion } from './version-declaracion';

// Días que una declaración enviada sigue apareciendo en el inicio (como el sistema viejo).
export const DIAS_ENVIADAS_VISIBLES = 60;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

export interface DeclaracionResumen {
  id: number;
  tipoMovimientoId: number;
  tipoMovimiento: string;
  estatusId: number;
  estatus: string;
  obligado: boolean;
  fechaDeclaracion: string | null;
  fechaEnvio: string | null;
  version: VersionDeclaracion;
  editable: boolean;
  aclaracion: EstadoAclaracion;
  /** Texto de la fecha desde la que se verá el PDF (modificación antes de la fecha límite). */
  pdfDisponibleDesde: string | null;
}

@Injectable()
export class DeclaracionesService {
  constructor(
    private readonly acceso: DeclaracionAccesoService,
    @InjectModel(ServidorPublico)
    private readonly servidorModel: typeof ServidorPublico,
    @InjectModel(Declaracion, 'declaranet')
    private readonly declaracionModel: typeof Declaracion,
    @InjectModel(TipoMovimiento, 'declaranet')
    private readonly tipoMovimientoModel: typeof TipoMovimiento,
    @InjectModel(EstatusDeclaracion, 'declaranet')
    private readonly estatusModel: typeof EstatusDeclaracion,
    @Inject(forwardRef(() => AclaracionesService))
    private readonly aclaraciones: AclaracionesService,
    private readonly config: ConfigService,
  ) {}

  /**
   * Pendientes (sin fecha de envío) y enviadas en los últimos 60 días, sin intereses
   * (tipo 5) ni declaraciones donde el servidor no está obligado; como el inicio viejo.
   */
  async listar(
    userId: number,
    ahora: Date = new Date(),
  ): Promise<DeclaracionResumen[]> {
    const servidorId = await this.acceso.servidorDeUsuario(userId);
    const desde = new Date(
      ahora.getTime() - DIAS_ENVIADAS_VISIBLES * MS_POR_DIA,
    );
    const declaraciones = await this.declaracionModel.findAll({
      where: {
        servidorPublicoId: servidorId,
        tipoMovimientoId: { [Op.ne]: TIPO_MOVIMIENTO.INTERESES },
        obligado: { [Op.ne]: 0 },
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
    return this.resumir(declaraciones, servidorId);
  }

  /** Resumen de una declaración propia (404 si no existe o es de otro). */
  async resumen(
    declaracionId: number,
    userId: number,
  ): Promise<DeclaracionResumen> {
    const declaracion = await this.acceso.obtenerPropia(declaracionId, userId);
    const [resumen] = await this.resumir(
      [declaracion],
      declaracion.servidorPublicoId,
    );
    return resumen;
  }

  private async resumir(
    declaraciones: Declaracion[],
    servidorId: number,
  ): Promise<DeclaracionResumen[]> {
    if (declaraciones.length === 0) return [];
    const [tipos, estatus, servidor] = await Promise.all([
      this.tipoMovimientoModel.findAll(),
      this.estatusModel.findAll(),
      this.servidorModel.findByPk(servidorId, {
        attributes: ['id', 'nivelCargo'],
      }),
    ]);
    const nombreTipo = new Map(tipos.map((t) => [t.id, t.valor]));
    const nombreEstatus = new Map(estatus.map((e) => [e.id, e.estatus]));
    return Promise.all(
      declaraciones.map(async (d) => ({
        id: d.id,
        tipoMovimientoId: d.tipoMovimientoId ?? 0,
        tipoMovimiento: nombreTipo.get(d.tipoMovimientoId ?? 0) ?? '',
        estatusId: d.estatusDeclaracionId ?? 0,
        estatus: nombreEstatus.get(d.estatusDeclaracionId ?? 0) ?? '',
        // Como el sistema viejo: solo un 0 explícito es "no obligado".
        obligado: d.obligado !== false && Number(d.obligado) !== 0,
        fechaDeclaracion: d.fechaDeclaracion,
        fechaEnvio: d.fechaEnvio,
        // Nivel de la declaración y, si no tiene, el del padrón.
        version: versionDeclaracion(d.nivelCargo ?? servidor?.nivelCargo),
        editable: !estaEnviada(d),
        aclaracion: await this.aclaraciones.estado(d),
        pdfDisponibleDesde: this.pdfDisponibleDesde(d.tipoMovimientoId),
      })),
    );
  }

  private pdfDisponibleDesde(tipoMovimientoId: number | null): string | null {
    const fecha = this.config.get<string | null>('modificacion.fechaLimite');
    return fecha && antesDeFechaLimite(tipoMovimientoId, fecha)
      ? textoFechaLimite(fecha)
      : null;
  }
}
