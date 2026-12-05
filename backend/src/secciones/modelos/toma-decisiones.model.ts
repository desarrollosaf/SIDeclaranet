import { Table, Column, Model, DataType } from 'sequelize-typescript';

// participacions del sistema viejo (sección toma-decisiones, modelo App\Participacion).
// `remuneracion` es texto ('1' sí, '2' no); `pais` es texto libre (paises_id no se usa).
@Table({
  tableName: 'participacions',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class ParticipacionDecision extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoRelacionesId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoInstitucionesId: number | null;

  @Column({ type: DataType.TEXT })
  declare especifiqueInstitucion: string | null;

  @Column({ type: DataType.TEXT })
  declare nombreInstitucion: string | null;

  @Column({ type: DataType.TEXT })
  declare rfc: string | null;

  @Column({ type: DataType.TEXT })
  declare puestoRol: string | null;

  @Column({ type: DataType.DATEONLY })
  declare fechaInicio: string | null;

  @Column({ type: DataType.TEXT })
  declare remuneracion: string | null;

  @Column({ type: DataType.INTEGER })
  declare montoMensual: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare lugaresUbicacionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare entidadesId: number | null;

  @Column({ type: DataType.STRING })
  declare pais: string | null;

  @Column({ type: DataType.TEXT })
  declare aclaraciones: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare declaracionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare motivoBajasId: number | null;

  @Column({ type: DataType.TEXT })
  declare motivoBaja: string | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;
}
