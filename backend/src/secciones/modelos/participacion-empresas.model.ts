import { Table, Column, Model, DataType } from 'sequelize-typescript';

// participacion_empresas del sistema viejo (sección participacion-empresas). La columna del tipo de
// operación se llama tipo_operaciones_id; motivo_bajas_id/motivo_baja vienen de la migración 2021_03_19.
@Table({
  tableName: 'participacion_empresas',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class ParticipacionEmpresa extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare relacionTransmisoresId: number | null;

  @Column({ type: DataType.STRING })
  declare participacionOtro: string | null;

  @Column({ type: DataType.STRING })
  declare nombreEmpresa: string | null;

  @Column({ type: DataType.STRING })
  declare rfcEmpresa: string | null;

  @Column({ type: DataType.INTEGER })
  declare porcentaje: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoParticipacionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoSociedadId: number | null;

  @Column({ type: DataType.STRING })
  declare especifiqueSociedad: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoModalidadId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoRespuestaId: number | null;

  @Column({ type: DataType.INTEGER })
  declare montoMensual: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare partUbicacionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare sectorProductivoId: number | null;

  @Column({ type: DataType.STRING })
  declare especSector: string | null;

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
