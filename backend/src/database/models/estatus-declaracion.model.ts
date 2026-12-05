import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Catálogo estatus_declaraciones (1 Iniciada, 2 Terminada, 3 Enviada). Solo lectura.
@Table({
  tableName: 'estatus_declaraciones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class EstatusDeclaracion extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare estatus: string;
}
