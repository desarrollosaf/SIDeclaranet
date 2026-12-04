import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Catálogo de departamentos de cddiputados (solo lectura), ligado a una dirección.
@Table({
  tableName: 'tipo_departamento',
  timestamps: true,
  underscored: true,
  paranoid: true,
})
export class TipoDepartamento extends Model {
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

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'id_Direccion' })
  declare idDireccion: number;
}
