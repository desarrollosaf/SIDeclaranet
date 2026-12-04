import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Catálogo de adscripciones de cddiputados (solo lectura).
@Table({
  tableName: 'tipo_dependencia',
  timestamps: true,
  underscored: true,
  paranoid: true,
})
export class TipoDependencia extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare nombre: string;
}
