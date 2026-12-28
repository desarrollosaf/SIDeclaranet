import {
  ConflictException,
  GoneException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/sequelize';
import { ocultarCorreos } from '../common/correos';
import { enlaceEnRespuesta } from '../common/enlace-en-respuesta';
import { Declaracion } from '../database/models/declaracion.model';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import { SolicitudDeclaracionReporte } from '../database/models/solicitud-declaracion-reporte.model';
import { TipoMovimiento } from '../database/models/tipo-movimiento.model';
import { antesDeFechaLimite } from '../declaracion/fecha-limite-modificacion';
import { mensajeFechaLimite } from '../declaraciones-pdf/declaracion-pdf.controller';
import { DeclaracionPdfService } from '../declaraciones-pdf/declaracion-pdf.service';
import { CorreoService } from '../documentos/correo.service';
import { plantillaCorreo } from '../documentos/correo-plantilla';
import {
  AlmacenTokensService,
  VIGENCIA_TOKEN_MS,
} from './almacen-tokens.service';

export const MENSAJE_ENLACE_CADUCADO =
  'El enlace ha caducado, solicita uno nuevo.';
export const ASUNTO_SOLICITUD = 'Token de validación para DeclaraLegis net.';
export const MENSAJE_ENLACE_ENVIADO =
  'Si el correo está registrado y tiene una declaración enviada, recibirás un enlace en unos minutos. Revisa tu bandeja de entrada.';

// Estatus "Enviada" del catálogo de estatus de declaración.
const ESTATUS_ENVIADA = 3;

export interface RespuestaSolicitud {
  mensaje: string;
  /** Solo para probar, con ENLACE_EN_RESPUESTA=true y fuera de producción. */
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
    private readonly correo: CorreoService,
    private readonly declaracionPdf: DeclaracionPdfService,
    private readonly config: ConfigService,
  ) {}

  /**
   * Responde siempre lo mismo, exista o no el correo, para no revelar quién está
   * registrado. El enlace se genera en segundo plano para que el tiempo de respuesta
   * tampoco lo delate; solo en pruebas (enlaceEnRespuesta) se espera para devolverlo.
   */
  async solicitar(email: string): Promise<RespuestaSolicitud> {
    const trabajo = this.generarEnlace(email).catch((error: unknown) => {
      const detalle =
        error instanceof Error ? (error.stack ?? error.message) : String(error);
      // El error del correo puede traer la dirección del destinatario.
      this.logger.error(
        'No se pudo generar el enlace de declaración',
        ocultarCorreos(detalle.split(email).join('<correo>')),
      );
      return null;
    });

    const respuesta: RespuestaSolicitud = { mensaje: MENSAJE_ENLACE_ENVIADO };
    if (enlaceEnRespuesta()) {
      const enlace = await trabajo;
      if (enlace) respuesta.enlaceDesarrollo = enlace;
    }
    return respuesta;
  }

  /**
   * Busca al servidor por su correo personal y su última declaración enviada, genera un
   * enlace temporal, registra la solicitud y manda el enlace por correo (con
   * ENVIOS_HABILITADOS apagado el correo solo se registra o va a Mailpit). Devuelve null
   * si no hay a quién mandarlo.
   */
  private async generarEnlace(email: string): Promise<string | null> {
    const servidor = await this.servidorModel.findOne({
      attributes: ['id', 'nombre', 'primerApellido', 'segundoApellido'],
      where: { cPersonal: email },
    });
    if (!servidor) {
      this.logger.log('Solicitud sin enlace: el correo no está registrado');
      return null;
    }

    const declaracion = await this.declaracionModel.findOne({
      attributes: ['id'],
      where: {
        servidorPublicoId: servidor.id,
        estatusDeclaracionId: ESTATUS_ENVIADA,
      },
      order: [['updatedAt', 'DESC']],
    });
    if (!declaracion) {
      this.logger.log(
        `Solicitud sin enlace: el servidor ${servidor.id} no tiene declaración enviada`,
      );
      return null;
    }

    const token = this.tokens.crear(declaracion.id, servidor.id);
    await this.reporteModel.create({ declaracionId: declaracion.id });

    const base = (process.env.FRONTEND_URL || 'http://localhost:4230').replace(
      /\/+$/,
      '',
    );
    const enlace = `${base}/solicitud/${token}`;
    const nombre = [
      servidor.nombre,
      servidor.primerApellido,
      servidor.segundoApellido,
    ]
      .filter(Boolean)
      .join(' ');
    const minutos = Math.round(VIGENCIA_TOKEN_MS / 60_000);
    await this.correo.enviar({
      para: email,
      asunto: ASUNTO_SOLICITUD,
      html: plantillaCorreo({
        nombre,
        email,
        parrafos: [
          `Se le informa que el enlace de acceso que se envía es único, personal, confidencial e intransferible y deberá ser utilizado única y exclusivamente para las funciones asignadas. El enlace tiene una vigencia de ${minutos} minutos para que pueda ser utilizado por el usuario y llevar a cabo sus transacciones. Su uso será bajo exclusiva responsabilidad del titular, por lo tanto, por ningún motivo deberá hacerlo del conocimiento de otra(s) persona(s).`,
        ],
        boton: { texto: 'Ver declaración', url: enlace },
      }),
    });
    this.logger.log(`Enlace generado para la declaración ${declaracion.id}`);
    return enlace;
  }

  /**
   * Datos de la declaración ligada a un enlace vigente. 410 si no existe o caducó; 409 si
   * es una modificación y todavía no llega la fecha límite.
   */
  async detalle(token: string): Promise<DetalleSolicitud> {
    const datos = this.tokens.obtener(token);
    if (!datos) throw new GoneException(MENSAJE_ENLACE_CADUCADO);

    const declaracion = await this.declaracionModel.findByPk(
      datos.declaracionId,
      { attributes: ['id', 'tipoMovimientoId', 'fechaDeclaracion'] },
    );
    if (!declaracion) throw new GoneException(MENSAJE_ENLACE_CADUCADO);
    this.exigirFechaLimite(declaracion.tipoMovimientoId);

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

  /** PDF de la declaración ligada a un enlace vigente. Mismos errores que `detalle`. */
  async pdf(token: string): Promise<Buffer> {
    const datos = this.tokens.obtener(token);
    if (!datos) throw new GoneException(MENSAJE_ENLACE_CADUCADO);
    const declaracion = await this.declaracionModel.findByPk(
      datos.declaracionId,
      { attributes: ['id', 'tipoMovimientoId'] },
    );
    if (!declaracion) throw new GoneException(MENSAJE_ENLACE_CADUCADO);
    this.exigirFechaLimite(declaracion.tipoMovimientoId);
    // El token solo se emite para una declaración ya enviada, así que se cachea el PDF.
    return this.declaracionPdf.generar(
      datos.servidorPublicoId,
      datos.declaracionId,
      true,
    );
  }

  /** La misma regla de fecha límite que el PDF del declarante con sesión. */
  private exigirFechaLimite(tipoMovimientoId: number | null | undefined) {
    const fecha = this.config.get<string | null>('modificacion.fechaLimite');
    if (fecha && antesDeFechaLimite(tipoMovimientoId, fecha)) {
      throw new ConflictException(mensajeFechaLimite(fecha));
    }
  }
}
