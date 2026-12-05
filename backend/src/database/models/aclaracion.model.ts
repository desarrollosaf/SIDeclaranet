import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Aclaraciones por sección (polimórfica, como en el sistema anterior: SIMCG y
// servidores-publicos la leen igual). `aclaracionableType` es el modelo viejo ("App\\Vehiculo").
@Table({
  tableName: 'aclaraciones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class Aclaracion extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT, allowNull: false })
  declare aclaracionableId: number;

  @Column({ type: DataType.STRING, allowNull: false })
  declare aclaracionableType: string;

  @Column({ type: DataType.TEXT('long') })
  declare observaciones: string | null;

  // En la tabla vieja es texto ("2026-06-03 10:15:00").
  @Column({ type: DataType.STRING })
  declare fechaAclaracion: string | null;
}
