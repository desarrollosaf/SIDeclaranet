import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import type { Response } from 'express';
import { JwtService } from '@nestjs/jwt';
import { BcryptService } from '../common/bcrypt/bcrypt.service';
import { User } from '../database/models/user.model';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import {
  MODEL_TYPE_USER,
  ModelHasRole,
} from '../database/models/model-has-role.model';
import { Rol } from '../database/models/rol.model';
import {
  CABECERA_SESION_VENCE,
  ponerCookieSesion,
  quitarCookieSesion,
} from './cookie-sesion';
import type { JwtPayload } from './guards/jwt-auth.guard';
import { SesionesCerradasService } from './sesiones-cerradas.service';

const CREDENCIALES_INVALIDAS = 'Credenciales inválidas';
const SESION_NO_VALIDA = 'Sesión no válida';
// Hash de relleno para que el tiempo de respuesta no revele si el correo existe.
const HASH_RELLENO =
  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

export interface UsuarioSesion {
  id: number;
  nombre: string;
  email: string;
  roles: string[];
}

@Injectable()
export class AuthService {
  constructor(
    @InjectConnection() private readonly sequelize: Sequelize,
    @InjectModel(User) private readonly userModel: typeof User,
    @InjectModel(ModelHasRole)
    private readonly modelHasRoleModel: typeof ModelHasRole,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly bcrypt: BcryptService,
    private readonly cerradas: SesionesCerradasService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.cargarUsuario({ email: email.trim() });

    // Laravel guarda los hashes como $2y$; bcryptjs los entiende como $2b$.
    const hash = user?.password.replace(/^\$2y\$/, '$2b$') ?? HASH_RELLENO;
    const passwordValida = await this.bcrypt.compare(password, hash);
    if (!user || !passwordValida) {
      throw new UnauthorizedException(CREDENCIALES_INVALIDAS);
    }

    // En Declaranet entran todos los declarantes (como en el sistema actual):
    // el rol es opcional y solo habilita módulos administrativos.
    const roles = await this.rolesDe(user.id);

    const sesion: JwtPayload = {
      sub: user.id,
      email: user.email,
      roles,
      sid: randomUUID(),
      huella: this.huellaDe(user.password),
    };

    return { sesion, usuario: this.armarUsuario(user, roles) };
  }

  // Token nuevo con el plazo completo de inactividad (sesión deslizante).
  firmarToken({ sub, email, roles, sid, huella }: JwtPayload) {
    return this.jwtService.signAsync(
      { sub, email, roles, sid, huella },
      {
        secret: this.configService.get<string>('auth.jwtSecret'),
        expiresIn: this.segundosSesion(),
      },
    );
  }

  // Firma, pone la cookie y avisa el vencimiento (epoch en segundos). El token nunca va en
  // el cuerpo ni en cabeceras que la página pueda leer.
  async ponerSesion(res: Response, payload: JwtPayload): Promise<number> {
    const segundos = this.segundosSesion();
    const vence = Math.floor(Date.now() / 1000) + segundos;
    const token = await this.firmarToken(payload);
    ponerCookieSesion(res, token, segundos, this.cookieSegura());
    res.setHeader(CABECERA_SESION_VENCE, String(vence));
    return vence;
  }

  // «Cerrar sesión»: no exige sesión válida. Si el token es nuestro (aunque haya vencido)
  // se anula su sid; la cookie se borra siempre.
  async cerrarSesion(token: string | null, res: Response): Promise<void> {
    if (token) {
      try {
        const { sid } = await this.jwtService.verifyAsync<JwtPayload>(token, {
          secret: this.configService.get<string>('auth.jwtSecret'),
          ignoreExpiration: true,
        });
        if (sid) this.cerradas.cerrar(sid);
      } catch {
        // Token ajeno o ilegible: no hay sesión que anular.
      }
    }
    quitarCookieSesion(res, this.cookieSegura());
  }

  // Una sola consulta: la sesión no está cerrada, el usuario existe y su contraseña no ha
  // cambiado (desde cualquier sistema). Devuelve los roles actuales de la BD (puede ser []).
  async validarSesion(payload: JwtPayload): Promise<string[]> {
    const { sub, sid, huella } = payload;
    // Sin sid o huella: token anterior a este cambio o de otro sistema.
    if (!sid || !huella) throw new UnauthorizedException(SESION_NO_VALIDA);
    const filas = await this.sequelize.query<{
      nombre: string | null;
      password: string;
    }>(
      `SELECT r.name AS nombre, u.password AS password
         FROM users u
         LEFT JOIN model_has_roles m ON m.model_id = u.id AND m.model_type = :tipo
         LEFT JOIN roles r ON r.id = m.role_id
        WHERE u.id = :id`,
      {
        replacements: { id: sub, tipo: MODEL_TYPE_USER },
        type: QueryTypes.SELECT,
      },
    );
    // El cierre se revisa después de consultar, por si ocurrió mientras tanto.
    if (
      this.cerradas.estaCerrada(sid) ||
      filas.length === 0 ||
      !this.mismaHuella(huella, filas[0].password)
    ) {
      throw new UnauthorizedException(SESION_NO_VALIDA);
    }
    return filas.map((f) => f.nombre).filter((n): n is string => !!n);
  }

  // Tras cambiar la contraseña: misma sesión (sid) con la huella nueva.
  async sesionTrasCambioDeContrasena(res: Response, payload: JwtPayload) {
    const user = await this.userModel.findByPk(payload.sub, {
      attributes: ['password'],
    });
    if (!user) throw new UnauthorizedException(SESION_NO_VALIDA);
    return this.ponerSesion(res, {
      ...payload,
      huella: this.huellaDe(user.password),
    });
  }

  // Datos de la sesión vigente (sin contraseña) para GET /auth/me.
  async perfil(id: number): Promise<UsuarioSesion> {
    const user = await this.cargarUsuario({ id });
    if (!user) throw new UnauthorizedException(SESION_NO_VALIDA);
    return this.armarUsuario(user, await this.rolesDe(id));
  }

  private segundosSesion(): number {
    return this.configService.get<number>('auth.jwtExpiresInSeconds') ?? 7200;
  }

  private cookieSegura(): boolean {
    return this.configService.get<boolean>('auth.cookieSegura') ?? false;
  }

  // Resume el hash de la contraseña sin exponerlo en el token.
  private huellaDe(hash: string): string {
    return createHmac(
      'sha256',
      this.configService.get<string>('auth.jwtSecret')!,
    )
      .update(hash)
      .digest('base64url')
      .slice(0, 22);
  }

  private mismaHuella(huella: string, hash: string): boolean {
    const recibida = Buffer.from(huella);
    const actual = Buffer.from(this.huellaDe(hash));
    // timingSafeEqual exige el mismo largo.
    return (
      recibida.length === actual.length && timingSafeEqual(recibida, actual)
    );
  }

  private cargarUsuario(where: { id: number } | { email: string }) {
    return this.userModel.findOne({
      where,
      include: [{ model: ServidorPublico, paranoid: false }],
    });
  }

  private async rolesDe(userId: number): Promise<string[]> {
    const asignaciones = await this.modelHasRoleModel.findAll({
      where: { modelType: MODEL_TYPE_USER, modelId: userId },
      include: [{ model: Rol }],
    });
    return asignaciones.map((a) => a.rol.name);
  }

  private armarUsuario(user: User, roles: string[]): UsuarioSesion {
    const s = user.servidor;
    const nombre = s
      ? [s.nombre, s.primerApellido, s.segundoApellido]
          .filter(Boolean)
          .join(' ')
      : user.name;
    return { id: user.id, nombre, email: user.email, roles };
  }
}
