import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Bienes muebles de la base declaranet-v2 (FK directa declaracion_id).
@Table({
  tableName: 'bienes_muebles',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BienMueble extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare declaracionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare titularBienId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoBienId: number | null;

  @Column({ type: DataType.STRING })
  declare especifique: string | null;

  @Column({ type: DataType.TEXT })
  declare descripcionBien: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoTerceroId: number | null;

  @Column({ type: DataType.STRING })
  declare nombreTercero: string | null;

  @Column({ type: DataType.STRING })
  declare denominacionRazon: string | null;

  @Column({ type: DataType.STRING })
  declare rfcTercero: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare transmisorPropiedadId: number | null;

  @Column({ type: DataType.STRING })
  declare nombreTransmisor: string | null;

  @Column({ type: DataType.STRING })
  declare denominacionRsTransmisor: string | null;

  @Column({ type: DataType.STRING })
  declare rfcTransmisor: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare relacionTransmisorId: number | null;

  @Column({ type: DataType.STRING })
  declare especifiqueRelacionTransmisor: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare formaAdquisicionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare formaPagoId: number | null;

  @Column({ type: DataType.INTEGER })
  declare valorAdquisicion: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoMonedaId: number | null;

  @Column({ type: DataType.DATEONLY })
  declare fechaAdquisicion: string | null;

  @Column({ type: DataType.TEXT })
  declare aclaraciones: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare motivoBajasId: number | null;

  @Column({ type: DataType.TEXT })
  declare motivoBaja: string | null;
}
