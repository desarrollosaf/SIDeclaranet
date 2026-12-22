import {
  ConflictException,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import {
  col,
  fn,
  Op,
  UniqueConstraintError,
  where,
  WhereOptions,
} from 'sequelize';
import { BcryptService } from '../common/bcrypt/bcrypt.service';
import { User } from '../database/models/user.model';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import { TipoDependencia } from '../database/models/tipo-dependencia.model';
import { TipoDireccion } from '../database/models/tipo-direccion.model';
import { TipoDepartamento } from '../database/models/tipo-departamento.model';
import { RegistroDto } from './dto/registro.dto';

export const MENSAJE_SIN_COINCIDENCIA =
  'Los datos no coinciden con el padrón de servidores públicos. Verifícalos o comunícate con la Dirección de Situación Patrimonial o la Dirección de Administración y Desarrollo de Personal: 722 279 6400, ext. 4203 y 4204.';
export const MENSAJE_CUENTA_EXISTENTE =
  'Ya existe una cuenta con estos datos. Si olvidaste tu contraseña, usa “Olvidé mi contraseña”.';
export const MENSAJE_CORREO_EN_USO =
  'Este correo ya está registrado con otra cuenta.';
export const MENSAJE_REGISTRO_EXITOSO =
  'Cuenta creada. Ya puedes iniciar sesión con tu correo y contraseña.';

const COSTO_BCRYPT = 10;

export interface OpcionCatalogo {
  id: number;
  nombre: string;
}

@Injectable()
export class RegistroService {
  constructor(
    @InjectConnection() private readonly sequelize: Sequelize,
    @InjectModel(User) private readonly userModel: typeof User,
    @InjectModel(ServidorPublico)
    private readonly servidorModel: typeof ServidorPublico,
    @InjectModel(TipoDependencia)
    private readonly dependenciaModel: typeof TipoDependencia,
    @InjectModel(TipoDireccion)
    private readonly direccionModel: typeof TipoDireccion,
    @InjectModel(TipoDepartamento)
    private readonly departamentoModel: typeof TipoDepartamento,
    private readonly bcrypt: BcryptService,
  ) {}

  dependencias(): Promise<OpcionCatalogo[]> {
    return this.dependenciaModel.findAll({
      attributes: ['id', 'nombre'],
      order: [['nombre', 'ASC']],
      raw: true,
    });
  }

  direcciones(idDependencia: number): Promise<OpcionCatalogo[]> {
    return this.direccionModel.findAll({
      attributes: ['id', 'nombre'],
      where: { idDependencia },
      order: [['nombre', 'ASC']],
      raw: true,
    });
  }

  departamentos(idDireccion: number): Promise<OpcionCatalogo[]> {
    return this.departamentoModel.findAll({
      attributes: ['id', 'nombre'],
      where: { idDireccion },
      order: [['nombre', 'ASC']],
      raw: true,
    });
  }

  /**
   * Alta de la cuenta de un declarante que ya está en el padrón. Todo en una transacción:
   * crea la fila de users y marca el registro en servidores_publicos.
   */
  async registrar(dto: RegistroDto): Promise<{ mensaje: string }> {
    // El hash se calcula antes de abrir la transacción para no retenerla durante bcrypt.
    const hash = await this.bcrypt.hash(dto.password, COSTO_BCRYPT);

    await this.sequelize.transaction(async (transaction) => {
      const servidor = await this.servidorModel.findOne({
        attributes: ['id', 'rfc'],
        where: this.condicionesPadron(dto),
        transaction,
      });
      if (!servidor) {
        throw new UnprocessableEntityException(MENSAJE_SIN_COINCIDENCIA);
      }

      const cuentaServidor = await this.userModel.findOne({
        attributes: ['id'],
        where: { servidorPublicoId: servidor.id },
        transaction,
      });
      if (cuentaServidor) throw new ConflictException(MENSAJE_CUENTA_EXISTENTE);

      const cuentaCorreo = await this.userModel.findOne({
        attributes: ['id'],
        where: { email: dto.email },
        transaction,
      });
      if (cuentaCorreo) throw new ConflictException(MENSAJE_CORREO_EN_USO);

      try {
        await this.userModel.create(
          {
            servidorPublicoId: servidor.id,
            // Igual que el sistema anterior: el nombre de la cuenta es el RFC.
            name: servidor.rfc,
            email: dto.email,
            password: hash,
          },
          { transaction },
        );
      } catch (error) {
        // Otro registro con el mismo correo ganó la carrera.
        if (error instanceof UniqueConstraintError) {
          throw new ConflictException(MENSAJE_CORREO_EN_USO);
        }
        throw error;
      }

      // El usuario de MySQL solo puede actualizar estas columnas (y updated_at).
      await this.servidorModel.update(
        { registro: true, cPersonal: dto.email },
        {
          where: { id: servidor.id },
          fields: ['registro', 'cPersonal'],
          transaction,
        },
      );

      // TODO: el sistema anterior también copiaba el correo a declaraciones.correo_personal
      // y enviaba un correo de bienvenida; ambos quedan pendientes (esa tabla aún no existe aquí).
    });

    return { mensaje: MENSAJE_REGISTRO_EXITOSO };
  }

  // Todos los datos deben coincidir con el padrón (sin importar espacios sobrantes;
  // la colación de la BD ya ignora mayúsculas y acentos).
  private condicionesPadron(dto: RegistroDto): WhereOptions {
    const igual = (columna: string, valor: string) =>
      where(fn('TRIM', col(columna)), valor);

    const condiciones: WhereOptions[] = [
      igual('rfc', dto.rfc),
      igual('curp', dto.curp),
      igual('homoclave', dto.homoclave),
      igual('nombre', dto.nombre),
      igual('primer_apellido', dto.primerApellido),
      igual('cve_issemym', dto.cveIssemym),
      { tipoDependencia: dto.tipoDependencia },
      { tipoDireccion: dto.tipoDireccion },
      { tipoDepartamento: dto.tipoDepartamento },
    ];

    if (dto.segundoApellido) {
      condiciones.push(igual('segundo_apellido', dto.segundoApellido));
    } else {
      // Sin segundo apellido: el padrón debe estar vacío en ese dato.
      condiciones.push({
        [Op.or]: [{ segundoApellido: null }, igual('segundo_apellido', '')],
      });
    }
    return { [Op.and]: condiciones };
  }
}
