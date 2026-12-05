import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Tabla fideicomisos de la base declaranet-v2 (sistema viejo). Filtra por declaracion_id.
@Table({
  tableName: 'fideicomisos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class Fideicomiso extends Model {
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
  declare tipoRelacionesId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoFideicomisosId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoParticipacionFideicomisosId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoPersonaFideicomiso: number | null;

  @Column({ type: DataType.STRING })
  declare nombrePersonaFisica: string | null;

  @Column({ type: DataType.STRING })
  declare rfcPersonaFisica: string | null;

  @Column({ type: DataType.STRING })
  declare nombrePersonaMoral: string | null;

  @Column({ type: DataType.STRING })
  declare rfcPersonaMoral: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoPersonaFideicomitente: number | null;

  @Column({ type: DataType.STRING })
  declare nombreFideicomitenteFisica: string | null;

  @Column({ type: DataType.STRING })
  declare rfcFideicomitenteFisica: string | null;

  @Column({ type: DataType.STRING })
  declare nombreFideicomitenteMoral: string | null;

  @Column({ type: DataType.STRING })
  declare rfcFideicomitenteMoral: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoPersonaFiduciario: number | null;

  @Column({ type: DataType.STRING })
  declare nombreFiduciarioFisica: string | null;

  @Column({ type: DataType.STRING })
  declare rfcFiduciarioFisica: string | null;

  @Column({ type: DataType.STRING })
  declare nombreFiduciarioMoral: string | null;

  @Column({ type: DataType.STRING })
  declare rfcFiduciarioMoral: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoPersonaFideicomisario: number | null;

  @Column({ type: DataType.STRING })
  declare nombreFideicomisarioFisica: string | null;

  @Column({ type: DataType.STRING })
  declare rfcFideicomisarioFisica: string | null;

  @Column({ type: DataType.STRING })
  declare nombreFideicomisarioMoral: string | null;

  @Column({ type: DataType.STRING })
  declare rfcFideicomisarioMoral: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare sectoresId: number | null;

  @Column({ type: DataType.STRING })
  declare especifiqueSector: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare lugaresUbicacionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare entidadesId: number | null;

  @Column({ type: DataType.STRING })
  declare pais: string | null;

  @Column({ type: DataType.TEXT })
  declare aclaraciones: string | null;
}
