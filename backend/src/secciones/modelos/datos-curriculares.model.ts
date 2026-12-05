import { Table, Column, Model, DataType } from 'sequelize-typescript';

// datos_curriculares: polimórfica (curricular_id + curricular_type = 'App\Declaracion').
// Su columna de motivo de baja es motivo_baja_id (no motivo_bajas_id).
@Table({
  tableName: 'datos_curriculares',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class DatoCurricular extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare curricularId: number;

  @Column({ type: DataType.STRING })
  declare curricularType: string;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare nivelId: number | null;

  @Column({ type: DataType.STRING })
  declare institucionEducativa: string | null;

  @Column({ type: DataType.STRING })
  declare carreraArea: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare estatusId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare documentoId: number | null;

  @Column({ type: DataType.DATEONLY })
  declare fechaDocumento: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare lugarUbicacionId: number | null;

  @Column({ type: DataType.TEXT })
  declare observaciones: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare motivoBajaId: number | null;

  @Column({ type: DataType.TEXT })
  declare motivoBaja: string | null;
}
