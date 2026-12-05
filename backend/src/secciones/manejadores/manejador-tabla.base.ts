import { NotFoundException } from '@nestjs/common';
import { Model, ModelStatic, Op, WhereOptions } from 'sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { MENSAJE_REGISTRO_NO_ENCONTRADO } from '../secciones.constantes';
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
export abstract class ManejadorTabla<
  F extends FilaSeccion,
> implements ManejadorSeccion {
  abstract readonly clave: SeccionClave;
  protected abstract readonly modelo: ModelStatic<F>;
  protected abstract readonly clase: new () => object;

  /** Filtro de la declaración: FK simple o polimórfica (id + type). También son los valores del alta. */
  protected abstract filtro(declaracion: Declaracion): Record<string, unknown>;
  /** DTO validado → columnas de la tabla (aquí van las validaciones contra catálogos). */
  protected abstract columnas(
    dto: object,
    declaracion: Declaracion,
  ): Promise<Record<string, unknown>>;
  /** Fila → registro en camelCase (sin id: lo agrega la base). */
  protected abstract registro(fila: F): Record<string, unknown>;
  /** Catálogos de la pantalla; recibe las filas vigentes para precargar dependientes. */
  protected abstract catalogos(filas: F[]): Promise<DatosSeccion['catalogos']>;
  protected fijos(_declaracion: Declaracion): Promise<DatosSeccion['fijos']> {
    return Promise.resolve(undefined);
  }

  /** Filas que no están dadas de baja (tipo_operacion 4). */
  protected vigentes(declaracion: Declaracion): WhereOptions {
    return {
      ...this.filtro(declaracion),
      [Op.or]: [
        { tipoOperacionId: null },
        { tipoOperacionId: { [Op.ne]: TIPO_OPERACION.BAJA } },
      ],
    };
  }

  private listar(declaracion: Declaracion): Promise<F[]> {
    return this.modelo.findAll({
      where: this.vigentes(declaracion),
      order: [['id', 'ASC']],
    });
  }

  async obtener(declaracion: Declaracion): Promise<DatosSeccion> {
    const filas = await this.listar(declaracion);
    return {
      registros: filas.map((f) => ({ id: f.id, ...this.registro(f) })),
      catalogos: await this.catalogos(filas),
      fijos: await this.fijos(declaracion),
    };
  }

  async tieneDatos(declaracion: Declaracion): Promise<boolean> {
    return (await this.modelo.count({ where: this.vigentes(declaracion) })) > 0;
  }

  /** Sección única: crea el registro o actualiza el vigente. */
  async guardar(declaracion: Declaracion, body: unknown): Promise<void> {
    const dto = await validarDto(this.clase, body);
    const columnas = await this.columnas(dto, declaracion);
    const fila = await this.modelo.findOne({
      where: this.vigentes(declaracion),
    });
    if (fila) await this.aplicarCambios(fila, columnas);
    else await this.alta(declaracion, columnas);
  }

  async crear(declaracion: Declaracion, body: unknown): Promise<void> {
    const dto = await validarDto(this.clase, body);
    await this.alta(declaracion, await this.columnas(dto, declaracion));
  }

  async actualizar(
    declaracion: Declaracion,
    registroId: number,
    body: unknown,
  ): Promise<void> {
    const fila = await this.buscar(declaracion, registroId);
    const dto = await validarDto(this.clase, body);
    await this.aplicarCambios(fila, await this.columnas(dto, declaracion));
  }

  /** Enviado: se marca tipo 4 (el PDF de modificación lo necesita); si no, borrado lógico. */
  async baja(declaracion: Declaracion, registroId: number): Promise<void> {
    const fila = await this.buscar(declaracion, registroId);
    if (fila.enviado) {
      await fila.update({ tipoOperacionId: TIPO_OPERACION.BAJA });
    } else {
      await fila.destroy();
    }
  }

  // Busca el registro filtrando también por la declaración.
  private async buscar(
    declaracion: Declaracion,
    registroId: number,
  ): Promise<F> {
    const fila = await this.modelo.findOne({
      where: { ...this.vigentes(declaracion), id: registroId } as WhereOptions,
    });
    if (!fila) throw new NotFoundException(MENSAJE_REGISTRO_NO_ENCONTRADO);
    return fila;
  }

  private async alta(
    declaracion: Declaracion,
    columnas: Record<string, unknown>,
  ): Promise<void> {
    await this.modelo.create({
      ...columnas,
      ...this.filtro(declaracion),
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
