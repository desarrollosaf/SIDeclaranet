import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Declaraciones de la base declaranet-v2 (conexión 'declaranet'). Solo se leen las columnas
// necesarias para la solicitud de declaración.
@Table({
  tableName: 'declaraciones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class Declaracion extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  // Referencia lógica al padrón de la conexión principal (otra base: sin llave foránea).
  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare servidorPublicoId: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoMovimientoId: number | null;

  @Column({ type: DataType.DATEONLY })
  declare fechaDeclaracion: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare estatusDeclaracionId: number | null;
}
