import { Table, Column, Model, DataType } from 'sequelize-typescript';

// representaciones del sistema viejo (sección representacion). El tipo de operación es
// tipo_operaciones_id; motivo_bajas_id/motivo_baja no están en migraciones pero el controlador
// viejo los escribe (supuesto: existen). nombre/rfc del representante es una sola columna.
@Table({
  tableName: 'representaciones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class Representacion extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare titularId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoRepresentacionId: number | null;

  @Column({ type: DataType.DATEONLY })
  declare fechaRepresentacion: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare regimenRepresentanteId: number | null;

  @Column({ type: DataType.STRING })
  declare nombreRepresentante: string | null;

  @Column({ type: DataType.STRING })
  declare rfcRepresentante: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare respuestaId: number | null;

  @Column({ type: DataType.INTEGER })
  declare montoMensual: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoSectorId: number | null;

  @Column({ type: DataType.STRING })
  declare especifique: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare lugarUbicaId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare entidadId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare paisId: number | null;

  @Column({ type: DataType.TEXT })
  declare observaciones: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare declaracionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'tipo_operaciones_id' })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare motivoBajasId: number | null;

  @Column({ type: DataType.TEXT })
  declare motivoBaja: string | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;
}
