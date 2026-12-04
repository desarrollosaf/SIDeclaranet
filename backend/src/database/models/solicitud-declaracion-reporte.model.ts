import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Bitácora de solicitudes de la versión electrónica de una declaración (una fila por enlace generado).
@Table({
  tableName: 'solicitud_declaracion_reportes',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class SolicitudDeclaracionReporte extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED, allowNull: false })
  declare declaracionId: number;
}
