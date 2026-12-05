import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Folio consecutivo propio de las declaraciones de intereses (tipo 5).
@Table({ tableName: 'folios_intereses', underscored: true, timestamps: true })
export class FolioIntereses extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED, allowNull: false })
  declare declaracionId: number;

  @Column({ type: DataType.INTEGER, allowNull: false })
  declare folio: number;
}
