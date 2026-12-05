import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Columnas de Datos generales de la tabla declaraciones (conexión 'declaranet'). Es un modelo
// aparte de Declaracion (fase 1) para no mezclar: aquí solo se declaran las columnas de la sección.
@Table({
  tableName: 'declaraciones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class DatosGeneralesDeclaracion extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare servidorPublicoId: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoMovimientoId: number | null;

  @Column({ type: DataType.STRING })
  declare correoInstitucional: string | null;

  @Column({ type: DataType.STRING })
  declare correoPersonal: string | null;

  @Column({ type: DataType.STRING })
  declare telefonoCasa: string | null;

  @Column({ type: DataType.STRING })
  declare telefonoPersonal: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare situacionPersonalId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare regimenMatrimonialId: number | null;

  @Column({ type: DataType.STRING })
  declare regimenEspecificar: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare paisId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare nacionalidadId: number | null;

  // Respuesta a la pregunta de la declaración (solo si no es inicial).
  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare respuestaId: number | null;

  @Column({ type: DataType.STRING })
  declare observaciones: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;
}
