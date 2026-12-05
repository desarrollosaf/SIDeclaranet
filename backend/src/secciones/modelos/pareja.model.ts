import { Table, Column, Model, DataType } from 'sequelize-typescript';

// datos_parejas del sistema viejo (una por declaración). El domicilio vive en la tabla
// polimórfica domicilios (domiciliable_type 'App\DatosPareja') y los empleos en
// experiencias_laborales (experienciable_type 'App\DatosPareja').
// La tabla no tiene motivo de baja; softDeletes se agregó en una migración posterior.
@Table({
  tableName: 'datos_parejas',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class DatosPareja extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare declaracionId: number;

  @Column({ type: DataType.STRING })
  declare nombre: string | null;

  @Column({ type: DataType.STRING })
  declare primerApellido: string | null;

  @Column({ type: DataType.STRING })
  declare segundoApellido: string | null;

  @Column({ type: DataType.DATEONLY })
  declare fechaNacimiento: string | null;

  @Column({ type: DataType.STRING })
  declare rfcPareja: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare relacionId: number | null;

  // ¿Es ciudadano extranjero? (extranjeros: 1 mexicano, 2 extranjero).
  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare ciudadanoId: number | null;

  @Column({ type: DataType.STRING })
  declare curp: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare respuestaDependienteId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare respuestaDomicilioId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare lugarResideId: number | null;

  @Column({ type: DataType.TEXT })
  declare observaciones: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;
}
