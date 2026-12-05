import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Tabla participacion_declaraciones de la base declaranet-v2 (sistema viejo). Filtra por declaracion_id.
@Table({
  tableName: 'participacion_declaraciones',
  underscored: true,
  timestamps: true,
  paranoid: false,
})
export class ParticipacionAsociacion extends Model {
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

  @Column({ type: DataType.STRING })
  declare nombre: string | null;

  @Column({ type: DataType.STRING })
  declare primerApellido: string | null;

  @Column({ type: DataType.STRING })
  declare segundoApellido: string | null;

  @Column({ type: DataType.DATEONLY })
  declare fechaNacimiento: string | null;

  @Column({ type: DataType.STRING })
  declare rfc: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoTitularDonativoId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare institucionParticipacionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoParticipacionId: number | null;

  @Column({ type: DataType.INTEGER })
  declare frecuenciaAnual: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOrganizacionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoColaboracionId: number | null;

  @Column({ type: DataType.TEXT })
  declare observaciones: string | null;
}
