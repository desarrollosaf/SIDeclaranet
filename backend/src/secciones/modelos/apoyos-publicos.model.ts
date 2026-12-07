import { Table, Column, Model, DataType } from 'sequelize-typescript';

// apoyo_beneficio del sistema viejo (sección apoyos-publicos). sin motivo_bajas_id/motivo_baja ni saldo_a_la_fecha
// (no existen en la base real).
@Table({
  tableName: 'apoyo_beneficio',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class ApoyoBeneficio extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare titularApoyoId: number | null;

  @Column({ type: DataType.STRING })
  declare especifiqueTitular: string | null;

  @Column({ type: DataType.STRING })
  declare nombrePrograma: string | null;

  @Column({ type: DataType.STRING })
  declare nombreInstitucion: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare nivelOrdenGobiernoId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoApoyoId: number | null;

  @Column({ type: DataType.STRING })
  declare especifiqueApoyo: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare formaRecepcionId: number | null;

  @Column({ type: DataType.STRING })
  declare especifiqueEspecie: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoDeMonedaId: number | null;

  @Column({ type: DataType.INTEGER })
  declare montoMensual: number | null;

  @Column({ type: DataType.TEXT })
  declare aclaracionesObservaciones: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare declaracionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;
}
