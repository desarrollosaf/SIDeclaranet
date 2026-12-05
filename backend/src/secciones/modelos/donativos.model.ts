import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Tabla donativos de la base declaranet-v2 (sistema viejo). Filtra por declaracion_id.
@Table({
  tableName: 'donativos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class Donativo extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare declaracionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare motivoBajasId: number | null;

  @Column({ type: DataType.TEXT })
  declare motivoBaja: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoDonativosId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare titularId: number | null;

  @Column({ type: DataType.STRING })
  declare especifiqueDependiente: string | null;

  @Column({ type: DataType.STRING })
  declare especifiqueFundacion: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare formaRecepcionId: number | null;

  @Column({ type: DataType.STRING })
  declare especifiqueOtro: string | null;

  @Column({ type: DataType.STRING })
  declare especifiqueDonativo: string | null;

  @Column({ type: DataType.DOUBLE })
  declare montoDonativo: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoMondedaId: number | null;

  @Column({ type: DataType.TEXT })
  declare observaciones: string | null;
}
