import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Catálogo de direcciones de cddiputados (solo lectura), ligado a una adscripción.
@Table({
  tableName: 'tipo_direccion',
  timestamps: true,
  underscored: true,
  paranoid: true,
})
export class TipoDireccion extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare nombre: string;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'id_Dependencia' })
  declare idDependencia: number;
}
