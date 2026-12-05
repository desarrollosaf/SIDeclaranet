import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Ventanas de aclaración (antes fijas en el código): para un tipo de movimiento y,
// si se indica, solo para las declaraciones con esa fecha_declaracion.
@Table({
  tableName: 'periodos_aclaracion',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class PeriodoAclaracion extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED, allowNull: false })
  declare tipoMovimientoId: number;

  @Column({ type: DataType.DATEONLY })
  declare fechaDeclaracion: string | null;

  @Column({ type: DataType.DATEONLY, allowNull: false })
  declare fechaInicio: string;

  @Column({ type: DataType.DATEONLY, allowNull: false })
  declare fechaFin: string;
}
