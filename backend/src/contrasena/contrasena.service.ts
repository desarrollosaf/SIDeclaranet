import {
  BadRequestException,
  GoneException,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/sequelize';
import { createHash, randomBytes } from 'node:crypto';
import { Op } from 'sequelize';
import { BcryptService } from '../common/bcrypt/bcrypt.service';
import { enmascararCorreo, ocultarCorreos } from '../common/correos';
import { enlaceEnRespuesta } from '../common/enlace-en-respuesta';
import { frontendUrl } from '../common/frontend-url';
import { RestablecimientoContrasena } from '../database/models/restablecimiento-contrasena.model';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import { User } from '../database/models/user.model';
import { CorreoService } from '../documentos/correo.service';
import { plantillaCorreo } from '../documentos/correo-plantilla';

export const MENSAJE_OLVIDE =
  'Si el correo está registrado, recibirás un enlace para cambiar tu contraseña. Revisa tu bandeja de entrada.';
export const MENSAJE_ENLACE_INVALIDO =
  'El enlace para cambiar la contraseña no es válido o ya caducó. Solicita uno nuevo.';
export const MENSAJE_RESTABLECIDA =
  'Tu contraseña se cambió. Ya puedes iniciar sesión con la nueva.';
export const MENSAJE_ACTUAL_INCORRECTA =
  'La contraseña ingresada no coincide con la actual.';
export const MENSAJE_IGUAL_A_ACTUAL =
  'La contraseña nueva debe ser distinta de la actual.';
export const MENSAJE_CAMBIADA = 'Tu contraseña se actualizó.';
export const MENSAJE_NO_HABILITADO =
  'Por ahora no es posible cambiar la contraseña desde aquí. Comunícate con la Contraloría para que te apoyen.';
export const ASUNTO_RESTABLECER = 'Solicitud de Cambio de Contraseña';

const COSTO_BCRYPT = 10;
const VIGENCIA_PREDETERMINADA_MIN = 60;

export interface RespuestaOlvide {
  mensaje: string;
  /** Solo para probar, con ENLACE_EN_RESPUESTA=true y fuera de producción. */
  enlaceDesarrollo?: string;
}

/** SHA-256 del token: en la base nunca se guarda el token en claro. */
export const hashToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');

/** Laravel guarda los hashes como $2y$; bcryptjs los entiende como $2b$. */
const normalizarHash = (hash: string): string =>
  hash.replace(/^\$2y\$/, '$2b$');

@Injectable()
export class ContrasenaService {
  private readonly logger = new Logger(ContrasenaService.name);

  constructor(
    @InjectModel(User) private readonly userModel: typeof User,
    @InjectModel(RestablecimientoContrasena, 'declaranet')
    private readonly restablecimientoModel: typeof RestablecimientoContrasena,
    private readonly correo: CorreoService,
    private readonly config: ConfigService,
    private readonly bcrypt: BcryptService,
  ) {}

  private vigenciaMinutos(): number {
    const valor = Number(this.config.get('RESTABLECER_VIGENCIA_MINUTOS'));
    return Number.isInteger(valor) && valor > 0
      ? valor
      : VIGENCIA_PREDETERMINADA_MIN;
  }

  /**
   * users vive en cddiputados (base compartida con SIMCG y el Declaranet anterior). Escribir
   * su contraseña exige encenderlo a propósito: CONTRASENA_ACTUALIZAR_USERS=true.
   */
  private verificarEscritura(): void {
    const valor = (this.config.get<string>('CONTRASENA_ACTUALIZAR_USERS') ?? '')
      .trim()
      .toLowerCase();
    if (valor !== 'true')
      throw new ServiceUnavailableException(MENSAJE_NO_HABILITADO);
  }

  /**
   * "Olvidé mi contraseña". La respuesta es la misma exista o no la cuenta, falle o no el
   * correo. El enlace se genera en segundo plano para que el tiempo de respuesta tampoco
   * delate la cuenta; solo en pruebas (enlaceEnRespuesta) se espera para devolverlo.
   * Sin permiso de escritura responde 503 sin buscar la cuenta: el enlace no serviría.
   */
  async solicitar(email: string, ahora = new Date()): Promise<RespuestaOlvide> {
    this.verificarEscritura();
    const trabajo = this.generarEnlace(email, ahora).catch((error: unknown) => {
      const detalle =
        error instanceof Error ? (error.stack ?? error.message) : String(error);
      // El error del correo o de la base puede traer la dirección.
      this.logger.error(
        'No se pudo generar el enlace para cambiar la contraseña',
        ocultarCorreos(detalle.split(email).join('<correo>')),
      );
      return null;
    });

    const respuesta: RespuestaOlvide = { mensaje: MENSAJE_OLVIDE };
    if (enlaceEnRespuesta()) {
      const enlace = await trabajo;
      if (enlace) respuesta.enlaceDesarrollo = enlace;
    }
    return respuesta;
  }

  /**
   * Si la cuenta existe, invalida sus enlaces anteriores, crea uno nuevo y lo manda por
   * correo. Devuelve null si no hay cuenta.
   */
  private async generarEnlace(
    email: string,
    ahora: Date,
  ): Promise<string | null> {
    const user = await this.userModel.findOne({
      where: { email },
      include: [{ model: ServidorPublico, paranoid: false }],
    });
    if (!user) {
      this.logger.log('Olvidé mi contraseña sin cuenta');
      return null;
    }

    await this.restablecimientoModel.update(
      { usadoEn: ahora },
      { where: { userId: user.id, usadoEn: null } },
    );
    const token = randomBytes(32).toString('base64url');
    const minutos = this.vigenciaMinutos();
    await this.restablecimientoModel.create({
      userId: user.id,
      tokenHash: hashToken(token),
      expiraEn: new Date(ahora.getTime() + minutos * 60_000),
    });

    const enlace = `${frontendUrl(this.config)}/restablecer-contrasena/${token}`;
    const s = user.servidor;
    const nombre = s
      ? [s.nombre, s.primerApellido, s.segundoApellido]
          .filter(Boolean)
          .join(' ')
      : user.name;
    await this.correo.enviar({
      para: user.email,
      asunto: ASUNTO_RESTABLECER,
      html: plantillaCorreo({
        nombre,
        email: user.email,
        parrafos: [
          `Ha recibido una solicitud de cambio de contraseña del sistema de declaraciones DeclaraLegis net. Se le informa que el medio de autenticación es único, personal, confidencial e intransferible y deberá ser utilizado única y exclusivamente para las funciones asignadas. El enlace tiene una vigencia de ${minutos} minutos y solo puede usarse una vez. Su uso será bajo exclusiva responsabilidad del titular, por lo tanto, por ningún motivo deberá hacerlo del conocimiento de otra(s) persona(s).`,
          'Si usted no solicitó el cambio, ignore este correo: su contraseña actual sigue siendo válida.',
        ],
        boton: { texto: 'Cambio de contraseña', url: enlace },
      }),
    });
    return enlace;
  }

  /** Enlace vigente y sin usar; 410 en otro caso. */
  private async enlaceVigente(
    token: string,
    ahora: Date,
  ): Promise<RestablecimientoContrasena> {
    const fila = await this.restablecimientoModel.findOne({
      where: {
        tokenHash: hashToken(token),
        usadoEn: null,
        expiraEn: { [Op.gt]: ahora },
      },
    });
    if (!fila) throw new GoneException(MENSAJE_ENLACE_INVALIDO);
    return fila;
  }

  /** Para la pantalla del enlace: indica si sigue vigente y el correo (enmascarado). */
  async verificar(
    token: string,
    ahora = new Date(),
  ): Promise<{ email: string }> {
    const fila = await this.enlaceVigente(token, ahora);
    const user = await this.userModel.findByPk(fila.userId, {
      attributes: ['email'],
    });
    if (!user) throw new GoneException(MENSAJE_ENLACE_INVALIDO);
    return { email: enmascararCorreo(user.email) };
  }

  /** Cambia la contraseña con un enlace vigente y lo marca como usado. */
  async restablecer(
    token: string,
    password: string,
    ahora = new Date(),
  ): Promise<{ mensaje: string }> {
    this.verificarEscritura();
    const fila = await this.enlaceVigente(token, ahora);
    // Se marca usado primero (condicionado a seguir libre) para que dos envíos simultáneos
    // del mismo enlace no lo usen dos veces.
    const [marcadas] = await this.restablecimientoModel.update(
      { usadoEn: ahora },
      { where: { id: fila.id, usadoEn: null } },
    );
    if (marcadas === 0) throw new GoneException(MENSAJE_ENLACE_INVALIDO);

    const hash = await this.bcrypt.hash(password, COSTO_BCRYPT);
    const [actualizados] = await this.userModel.update(
      { password: hash },
      { where: { id: fila.userId } },
    );
    if (actualizados === 0) throw new GoneException(MENSAJE_ENLACE_INVALIDO);
    this.logger.log(`Contraseña restablecida del usuario ${fila.userId}`);
    return { mensaje: MENSAJE_RESTABLECIDA };
  }

  /** "Cambiar contraseña" con sesión: exige la actual. */
  async cambiar(
    userId: number,
    actual: string,
    nueva: string,
  ): Promise<{ mensaje: string }> {
    this.verificarEscritura();
    const user = await this.userModel.findByPk(userId, {
      attributes: ['id', 'password'],
    });
    if (!user) throw new UnauthorizedException('Sesión no válida');
    const coincide = await this.bcrypt.compare(
      actual,
      normalizarHash(user.password),
    );
    if (!coincide) throw new BadRequestException(MENSAJE_ACTUAL_INCORRECTA);
    if (actual === nueva) throw new BadRequestException(MENSAJE_IGUAL_A_ACTUAL);

    const hash = await this.bcrypt.hash(nueva, COSTO_BCRYPT);
    await this.userModel.update({ password: hash }, { where: { id: userId } });
    // Un enlace de "Olvidé mi contraseña" pendiente ya no debe servir.
    await this.restablecimientoModel.update(
      { usadoEn: new Date() },
      { where: { userId, usadoEn: null } },
    );
    this.logger.log(`Contraseña cambiada por el usuario ${userId}`);
    return { mensaje: MENSAJE_CAMBIADA };
  }
}
