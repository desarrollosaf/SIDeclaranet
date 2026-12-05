import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../database/models/declaracion.model';
import { User } from '../database/models/user.model';
import { ESTATUS } from './constantes';

export const MENSAJE_DECLARACION_NO_ENCONTRADA = 'Declaración no encontrada';
export const MENSAJE_DECLARACION_ENVIADA = 'La declaración ya fue enviada';

/** Indica si la declaración ya se envió (estatus Enviada o con fecha de envío). */
export function estaEnviada(
  declaracion: Pick<Declaracion, 'estatusDeclaracionId' | 'fechaEnvio'>,
): boolean {
  return (
    declaracion.estatusDeclaracionId === ESTATUS.ENVIADA ||
    declaracion.fechaEnvio != null
  );
}

// Único punto de acceso a una declaración por id: toda ruta con :id debe pasar por aquí
// (cierra el IDOR del sistema viejo: nunca se revela si el id existe pero es de otro).
@Injectable()
export class DeclaracionAccesoService {
  constructor(
    @InjectModel(User) private readonly userModel: typeof User,
    @InjectModel(Declaracion, 'declaranet')
    private readonly declaracionModel: typeof Declaracion,
  ) {}

  /** servidores_publicos.id del usuario de la sesión (users.id = req.user.sub). */
  async servidorDeUsuario(userId: number): Promise<number> {
    const usuario = await this.userModel.findByPk(userId, {
      attributes: ['id', 'servidorPublicoId'],
    });
    if (!usuario)
      throw new NotFoundException(MENSAJE_DECLARACION_NO_ENCONTRADA);
    return usuario.servidorPublicoId;
  }

  /** La declaración si es del usuario; 404 si no existe o es de otro. */
  async obtenerPropia(
    declaracionId: number,
    userId: number,
  ): Promise<Declaracion> {
    const servidorId = await this.servidorDeUsuario(userId);
    const declaracion = await this.declaracionModel.findOne({
      where: { id: declaracionId, servidorPublicoId: servidorId },
    });
    if (!declaracion) {
      throw new NotFoundException(MENSAJE_DECLARACION_NO_ENCONTRADA);
    }
    return declaracion;
  }

  /** Igual que obtenerPropia, pero 409 si la declaración ya fue enviada. */
  async obtenerEditable(
    declaracionId: number,
    userId: number,
  ): Promise<Declaracion> {
    const declaracion = await this.obtenerPropia(declaracionId, userId);
    if (estaEnviada(declaracion)) {
      throw new ConflictException(MENSAJE_DECLARACION_ENVIADA);
    }
    return declaracion;
  }
}
