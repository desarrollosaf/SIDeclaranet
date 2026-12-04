import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Catálogo real de declaraciones.tipo_movimiento_id: tipo_movimientos_mcg
// (1 inicial-ingreso, 2 inicial-reingreso, 3 modificación, 4 conclusión, 5 intereses).
// La tabla tipo_movimientos no corresponde a esos ids.
@Table({
  tableName: 'tipo_movimientos_mcg',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class TipoMovimiento extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}
