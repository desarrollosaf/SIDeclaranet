import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Tabla intereses_personals de la base declaranet-v2 (sistema viejo). Filtra por declaracion_id.
@Table({
  tableName: 'intereses_personals',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class InteresPersonal extends Model {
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
  declare parentescoRelacionesId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare respuestasId: number | null;

  @Column({ type: DataType.STRING })
  declare curp: string | null;

  @Column({ type: DataType.STRING })
  declare otroEspecifique: string | null;

  @Column({ type: DataType.TEXT })
  declare observaciones: string | null;
}
