import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Catálogo de roles de cddiputados (solo lectura).
@Table({ tableName: 'roles', underscored: true, timestamps: true })
export class Rol extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.STRING, allowNull: false })
  declare name: string;

  @Column({ type: DataType.STRING, allowNull: false })
  declare guardName: string;
}
