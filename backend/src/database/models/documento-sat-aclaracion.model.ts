import { Table, Column, Model, DataType } from 'sequelize-typescript';

// PDF que acompaña la aclaración de la declaración fiscal.
@Table({
  tableName: 'documento_sats_aclaracion',
  underscored: true,
  timestamps: true,
})
export class DocumentoSatAclaracion extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED, allowNull: false })
  declare aclaracionId: number;

  @Column({ type: DataType.STRING })
  declare ruta: string | null;
}
