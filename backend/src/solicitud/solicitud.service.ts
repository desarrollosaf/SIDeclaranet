import {
  GoneException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { enlaceEnRespuesta } from '../common/enlace-en-respuesta';
import { Declaracion } from '../database/models/declaracion.model';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import { SolicitudDeclaracionReporte } from '../database/models/solicitud-declaracion-reporte.model';
import { TipoMovimiento } from '../database/models/tipo-movimiento.model';
import { DeclaracionPdfService } from '../declaraciones-pdf/declaracion-pdf.service';
import { CorreoService } from '../documentos/correo.service';
import { plantillaCorreo } from '../documentos/correo-plantilla';
import {
  AlmacenTokensService,
  VIGENCIA_TOKEN_MS,
} from './almacen-tokens.service';

export const MENSAJE_SIN_SERVIDOR =
  'No se encontró información con el correo ingresado. Verifica la información proporcionada.';
export const MENSAJE_SIN_DECLARACION =
  'No se encontraron declaraciones enviadas. Consulta con tu administrador.';
export const MENSAJE_ENLACE_CADUCADO =
  'El enlace ha caducado, solicita uno nuevo.';
export const ASUNTO_SOLICITUD = 'Token de validación para DeclaraLegis net.';
export const MENSAJE_ENLACE_ENVIADO =
  'Se envió un enlace a tu correo electrónico. Revisa tu bandeja de entrada.';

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
  ) {}

  /**
   * Busca al servidor por su correo personal y su última declaración enviada, genera un
   * enlace temporal, registra la solicitud y manda el enlace por correo (con
   * ENVIOS_HABILITADOS apagado el correo solo se registra o va a Mailpit).
   */
  async solicitar(email: string): Promise<RespuestaSolicitud> {
    const servidor = await this.servidorModel.findOne({
      attributes: ['id', 'nombre', 'primerApellido', 'segundoApellido'],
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
    this.logger.log(`Enlace de declaración generado para ${email}`);

    const respuesta: RespuestaSolicitud = { mensaje: MENSAJE_ENLACE_ENVIADO };
    if (enlaceEnRespuesta()) respuesta.enlaceDesarrollo = enlace;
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

  /** PDF de la declaración ligada a un enlace vigente. 410 si no existe o caducó. */
  async pdf(token: string): Promise<Buffer> {
    const datos = this.tokens.obtener(token);
    if (!datos) throw new GoneException(MENSAJE_ENLACE_CADUCADO);
    return this.declaracionPdf.generar(
      datos.servidorPublicoId,
      datos.declaracionId,
    );
  }
}
