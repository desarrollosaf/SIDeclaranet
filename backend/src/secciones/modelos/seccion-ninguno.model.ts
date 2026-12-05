import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Marca "Ninguno" de una sección múltiple por declaración (tabla nueva, ver migración
// secciones-ninguno). El sistema viejo no guardaba nada al elegir "Ninguno".
@Table({
  tableName: 'secciones_ninguno',
  underscored: true,
  timestamps: true,
})
export class SeccionNinguno extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED, allowNull: false })
  declare declaracionId: number;

  @Column({ type: DataType.STRING(50), allowNull: false })
  declare seccion: string;
}
