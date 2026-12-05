import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Model, ModelStatic, Op, WhereOptions } from 'sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { existeEnCatalogo, listarCatalogo } from '../catalogos';
import { BajaDto } from '../dto/baja.dto';
import { MotivoBaja } from '../modelos/catalogos.model';
import {
  MENSAJE_REGISTRO_NO_ENCONTRADO,
  MOTIVO_BAJA_OTRO,
} from '../secciones.constantes';
import { validarDto } from '../validar-dto';
import { DatosSeccion, ManejadorSeccion } from './manejador-seccion';

// Columnas comunes de las tablas de sección del sistema viejo.
export interface FilaSeccion extends Model {
  id: number;
  enviado: boolean | null;
  tipoOperacionId: number | null;
}

// Base de las secciones guardadas en su propia tabla (domicilios y, después, las múltiples).
// Aplica en el servidor las reglas de tipo de operación del sistema viejo y filtra siempre
// por la declaración, así un id de registro ajeno nunca se encuentra (sin IDOR).
// Las listas anidadas (ManejadorSubTabla) reutilizan todo con `padreId`.
export abstract class ManejadorTabla<
  F extends FilaSeccion,
> implements ManejadorSeccion {
  abstract readonly clave: SeccionClave;
  protected abstract readonly modelo: ModelStatic<F>;
  protected abstract readonly clase: new () => object;

  /**
   * Catálogo de motivos de baja. Las secciones cuya tabla tiene las columnas de motivo lo
   * inyectan (`@InjectModel(MotivoBaja, 'declaranet')`) y entonces la baja de un registro
   * enviado exige motivo y el GET trae `catalogos.motivosBaja`.
   */
  declare protected readonly motivoBajaModel?: ModelStatic<MotivoBaja>;
  /** Columna del id del motivo: casi siempre `motivoBajasId`; en algunas tablas `motivoBajaId`. */
  protected readonly columnaMotivoId: string = 'motivoBajasId';
  protected readonly columnaMotivoTexto: string = 'motivoBaja';

  /** Filtro de la declaración: FK simple o polimórfica (id + type). También son los valores del alta. */
  protected abstract filtro(
    declaracion: Declaracion,
    padreId?: number,
  ): Record<string, unknown>;
  /** DTO validado → columnas de la tabla (aquí van las validaciones contra catálogos). */
  protected abstract columnas(
    dto: object,
    declaracion: Declaracion,
    padreId?: number,
  ): Promise<Record<string, unknown>>;
  /** Fila → registro en camelCase (sin id: lo agrega la base). */
  protected abstract registro(fila: F): Record<string, unknown>;
  /** Catálogos de la pantalla; recibe las filas vigentes para precargar dependientes. */
  protected abstract catalogos(filas: F[]): Promise<DatosSeccion['catalogos']>;
  protected fijos(declaracion: Declaracion): Promise<DatosSeccion['fijos']> {
    void declaracion; // parámetro para las subclases
    return Promise.resolve(undefined);
  }

  /**
   * Gancho previo a guardar: recibe las columnas ya validadas y devuelve las que se guardan.
   * Aquí se recalculan los totales (nunca se confía en el cliente) y se limpian columnas
   * que no aplican según otras.
   */
  protected antesDeGuardar(
    valores: Record<string, unknown>,
    declaracion: Declaracion,
    padreId?: number,
  ): Record<string, unknown> | Promise<Record<string, unknown>> {
    void declaracion; // parámetros para las subclases
    void padreId;
    return valores;
  }

  /** Filas que no están dadas de baja (tipo_operacion 4). */
  protected vigentes(declaracion: Declaracion, padreId?: number): WhereOptions {
    return {
      ...this.filtro(declaracion, padreId),
      [Op.or]: [
        { tipoOperacionId: null },
        { tipoOperacionId: { [Op.ne]: TIPO_OPERACION.BAJA } },
      ],
    };
  }

  private listar(declaracion: Declaracion, padreId?: number): Promise<F[]> {
    return this.modelo.findAll({
      where: this.vigentes(declaracion, padreId),
      order: [['id', 'ASC']],
    });
  }

  protected async obtenerEn(
    declaracion: Declaracion,
    padreId?: number,
  ): Promise<DatosSeccion> {
    const filas = await this.listar(declaracion, padreId);
    const catalogos = await this.catalogos(filas);
    if (this.motivoBajaModel) {
      catalogos['motivosBaja'] = await listarCatalogo(
        this.motivoBajaModel,
        'valor',
      );
    }
    return {
      registros: filas.map((f) => ({
        id: f.id,
        tipoOperacionId: f.tipoOperacionId,
        enviado: !!f.enviado,
        ...this.registro(f),
      })),
      catalogos,
      fijos: await this.fijos(declaracion),
    };
  }

  obtener(declaracion: Declaracion): Promise<DatosSeccion> {
    return this.obtenerEn(declaracion);
  }

  async tieneDatos(declaracion: Declaracion): Promise<boolean> {
    return (await this.modelo.count({ where: this.vigentes(declaracion) })) > 0;
  }

  /** true si el registro vigente existe en la declaración. */
  async existeRegistro(
    declaracion: Declaracion,
    registroId: number,
  ): Promise<boolean> {
    return (
      (await this.modelo.count({
        where: {
          ...this.vigentes(declaracion),
          id: registroId,
        } as WhereOptions,
      })) > 0
    );
  }

  /** Sección única: crea el registro o actualiza el vigente. */
  async guardar(declaracion: Declaracion, body: unknown): Promise<void> {
    const dto = await validarDto(this.clase, body);
    const columnas = await this.armarColumnas(dto, declaracion);
    const fila = await this.modelo.findOne({
      where: this.vigentes(declaracion),
    });
    if (fila) await this.aplicarCambios(fila, columnas);
    else await this.alta(declaracion, columnas);
  }

  crear(declaracion: Declaracion, body: unknown): Promise<void> {
    return this.crearEn(declaracion, body);
  }

  actualizar(
    declaracion: Declaracion,
    registroId: number,
    body: unknown,
  ): Promise<void> {
    return this.actualizarEn(declaracion, registroId, body);
  }

  baja(
    declaracion: Declaracion,
    registroId: number,
    body?: unknown,
  ): Promise<void> {
    return this.bajaEn(declaracion, registroId, body);
  }

  protected async crearEn(
    declaracion: Declaracion,
    body: unknown,
    padreId?: number,
  ): Promise<void> {
    const dto = await validarDto(this.clase, body);
    await this.alta(
      declaracion,
      await this.armarColumnas(dto, declaracion, padreId),
      padreId,
    );
  }

  protected async actualizarEn(
    declaracion: Declaracion,
    registroId: number,
    body: unknown,
    padreId?: number,
  ): Promise<void> {
    const fila = await this.buscar(declaracion, registroId, padreId);
    const dto = await validarDto(this.clase, body);
    await this.aplicarCambios(
      fila,
      await this.armarColumnas(dto, declaracion, padreId),
    );
  }

  /**
   * Enviado: se marca tipo 4 con su motivo (el PDF de modificación lo necesita); si no, borrado
   * lógico y el motivo no se pide.
   */
  protected async bajaEn(
    declaracion: Declaracion,
    registroId: number,
    body?: unknown,
    padreId?: number,
  ): Promise<void> {
    const fila = await this.buscar(declaracion, registroId, padreId);
    if (!fila.enviado) {
      await fila.destroy();
      return;
    }
    const motivo = await this.validarMotivo(body);
    await fila.update({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      ...motivo,
    } as never);
  }

  // Valida { motivoBajaId, motivoBaja } contra el catálogo y devuelve las columnas a guardar.
  private async validarMotivo(body: unknown): Promise<Record<string, unknown>> {
    if (!this.motivoBajaModel) return {};
    const dto = await validarDto(BajaDto, body ?? {});
    if (dto.motivoBajaId == null) {
      throw new BadRequestException('El motivo de baja es obligatorio');
    }
    if (!(await existeEnCatalogo(this.motivoBajaModel, dto.motivoBajaId))) {
      throw new BadRequestException('El motivo de baja no es válido');
    }
    const otro = dto.motivoBajaId === MOTIVO_BAJA_OTRO;
    if (otro && !dto.motivoBaja) {
      throw new BadRequestException('Especifique el motivo de baja');
    }
    return {
      [this.columnaMotivoId]: dto.motivoBajaId,
      [this.columnaMotivoTexto]: otro ? dto.motivoBaja : null,
    };
  }

  private async armarColumnas(
    dto: object,
    declaracion: Declaracion,
    padreId?: number,
  ): Promise<Record<string, unknown>> {
    const columnas = await this.columnas(dto, declaracion, padreId);
    return this.antesDeGuardar(columnas, declaracion, padreId);
  }

  // Busca el registro filtrando también por la declaración (y por el padre en sublistas).
  private async buscar(
    declaracion: Declaracion,
    registroId: number,
    padreId?: number,
  ): Promise<F> {
    const fila = await this.modelo.findOne({
      where: {
        ...this.vigentes(declaracion, padreId),
        id: registroId,
      } as WhereOptions,
    });
    if (!fila) throw new NotFoundException(MENSAJE_REGISTRO_NO_ENCONTRADO);
    return fila;
  }

  private async alta(
    declaracion: Declaracion,
    columnas: Record<string, unknown>,
    padreId?: number,
  ): Promise<void> {
    await this.modelo.create({
      ...columnas,
      ...this.filtro(declaracion, padreId),
      tipoOperacionId: TIPO_OPERACION.AGREGAR,
    } as never);
  }

  // Si ya se envió pasa a MODIFICAR; si no, conserva su tipo de operación.
  private async aplicarCambios(
    fila: F,
    columnas: Record<string, unknown>,
  ): Promise<void> {
    await fila.update({
      ...columnas,
      tipoOperacionId: fila.enviado
        ? TIPO_OPERACION.MODIFICAR
        : fila.tipoOperacionId,
    } as never);
  }
}
