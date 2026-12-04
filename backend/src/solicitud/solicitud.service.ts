import {
  GoneException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../database/models/declaracion.model';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import { SolicitudDeclaracionReporte } from '../database/models/solicitud-declaracion-reporte.model';
import { TipoMovimiento } from '../database/models/tipo-movimiento.model';
import { AlmacenTokensService } from './almacen-tokens.service';

export const MENSAJE_SIN_SERVIDOR =
  'No se encontró información con el correo ingresado. Verifica la información proporcionada.';
export const MENSAJE_SIN_DECLARACION =
  'No se encontraron declaraciones enviadas. Consulta con tu administrador.';
export const MENSAJE_ENLACE_CADUCADO =
  'El enlace ha caducado, solicita uno nuevo.';
export const MENSAJE_ENLACE_ENVIADO =
  'Se envió un enlace a tu correo electrónico. Revisa tu bandeja de entrada.';

// Estatus "Enviada" del catálogo de estatus de declaración.
const ESTATUS_ENVIADA = 3;

export interface RespuestaSolicitud {
  mensaje: string;
  /** Solo fuera de producción: como no se envía correo, el enlace se devuelve para probar. */
  enlaceDesarrollo?: string;
}

export interface DetalleSolicitud {
  declaracionId: number;
  fechaDeclaracion: string | null;
  tipoMovimiento: string | number | null;
  nombre: string;
}

@Injectable()
export class SolicitudService {
  private readonly logger = new Logger(SolicitudService.name);

  constructor(
    @InjectModel(ServidorPublico)
    private readonly servidorModel: typeof ServidorPublico,
    @InjectModel(Declaracion, 'declaranet')
    private readonly declaracionModel: typeof Declaracion,
    @InjectModel(TipoMovimiento, 'declaranet')
    private readonly tipoMovimientoModel: typeof TipoMovimiento,
    @InjectModel(SolicitudDeclaracionReporte, 'declaranet')
    private readonly reporteModel: typeof SolicitudDeclaracionReporte,
    private readonly tokens: AlmacenTokensService,
  ) {}

  /**
   * Busca al servidor por su correo personal y su última declaración enviada, genera un
   * enlace temporal y registra la solicitud. El envío del correo está SIMULADO.
   */
  async solicitar(email: string): Promise<RespuestaSolicitud> {
    const servidor = await this.servidorModel.findOne({
      attributes: ['id'],
      where: { cPersonal: email },
    });
    if (!servidor) throw new NotFoundException(MENSAJE_SIN_SERVIDOR);

    const declaracion = await this.declaracionModel.findOne({
      attributes: ['id'],
      where: {
        servidorPublicoId: servidor.id,
        estatusDeclaracionId: ESTATUS_ENVIADA,
      },
      order: [['updatedAt', 'DESC']],
    });
    if (!declaracion) throw new NotFoundException(MENSAJE_SIN_DECLARACION);

    const token = this.tokens.crear(declaracion.id, servidor.id);
    await this.reporteModel.create({ declaracionId: declaracion.id });

    const enlace = `${process.env.FRONTEND_URL ?? 'http://localhost:4230'}/solicitud/${token}`;
    // TODO: enviar `enlace` por correo a `email` cuando exista el servicio de correo.
    // Por ahora el envío es simulado: solo se registra en la bitácora (sin conexiones externas).
    this.logger.log(
      `[SIMULADO] Enlace de declaración para ${email}: ${enlace}`,
    );

    const respuesta: RespuestaSolicitud = { mensaje: MENSAJE_ENLACE_ENVIADO };
    if (process.env.NODE_ENV !== 'production')
      respuesta.enlaceDesarrollo = enlace;
    return respuesta;
  }

  /** Datos de la declaración ligada a un enlace vigente. 410 si no existe o caducó. */
  async detalle(token: string): Promise<DetalleSolicitud> {
    const datos = this.tokens.obtener(token);
    if (!datos) throw new GoneException(MENSAJE_ENLACE_CADUCADO);

    const declaracion = await this.declaracionModel.findByPk(
      datos.declaracionId,
      { attributes: ['id', 'tipoMovimientoId', 'fechaDeclaracion'] },
    );
    if (!declaracion) throw new GoneException(MENSAJE_ENLACE_CADUCADO);

    const servidor = await this.servidorModel.findByPk(
      datos.servidorPublicoId,
      {
        attributes: ['nombre', 'primerApellido', 'segundoApellido'],
      },
    );
    const nombre = [
      servidor?.nombre,
      servidor?.primerApellido,
      servidor?.segundoApellido,
    ]
      .filter(Boolean)
      .join(' ');

    let tipoMovimiento: string | number | null = declaracion.tipoMovimientoId;
    if (declaracion.tipoMovimientoId) {
      const tipo = await this.tipoMovimientoModel.findByPk(
        declaracion.tipoMovimientoId,
        { attributes: ['valor'] },
      );
      if (tipo?.valor) tipoMovimiento = tipo.valor;
    }

    return {
      declaracionId: declaracion.id,
      fechaDeclaracion: declaracion.fechaDeclaracion,
      tipoMovimiento,
      nombre,
    };
  }
}
