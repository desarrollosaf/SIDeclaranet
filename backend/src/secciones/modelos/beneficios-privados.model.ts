import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Tabla beneficios_privados de la base declaranet-v2 (sistema viejo). Filtra por declaracion_id.
@Table({
  tableName: 'beneficios_privados',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BeneficioPrivado extends Model {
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
  declare tipoBeneficioId: number | null;

  @Column({ type: DataType.STRING })
  declare tipoBeneficio: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare beneficiarioId: number | null;

  @Column({ type: DataType.STRING })
  declare beneficiario: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare sectorId: number | null;

  @Column({ type: DataType.STRING })
  declare sector: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare otorganteId: number | null;

  @Column({ type: DataType.STRING })
  declare nombreOtorgante: string | null;

  @Column({ type: DataType.STRING })
  declare razonSocialOtorgante: string | null;

  @Column({ type: DataType.STRING })
  declare rfcOtorgante: string | null;

  @Column({ type: DataType.STRING, field: 'rfc_otorganteM' })
  declare rfcOtorganteM: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare formaRecepcionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoMonedasId: number | null;

  @Column({ type: DataType.STRING })
  declare especie: string | null;

  @Column({ type: DataType.INTEGER })
  declare montoMensual: number | null;

  @Column({ type: DataType.TEXT })
  declare aclaraciones: string | null;
}
