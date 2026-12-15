import { Table, Column, Model, DataType } from 'sequelize-typescript';

// fue_servidor_publicos: un registro por declaración (FK declaracion_id). Los montos son
// enteros en la base del sistema viejo (se guardan redondeados a pesos).
@Table({
  tableName: 'fue_servidor_publicos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class FueServidorPublico extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare declaracionId: number;

  @Column({ type: DataType.BOOLEAN })
  declare fueServidorPublico: boolean | null;

  @Column({ type: DataType.DATEONLY })
  declare fechaInicio: string | null;

  @Column({ type: DataType.DATEONLY })
  declare fechaConclusion: string | null;

  @Column({ type: DataType.INTEGER })
  declare remuneracionNeta: number | null;

  @Column({ type: DataType.INTEGER })
  declare otrosIngresosTotal: number | null;

  @Column({ type: DataType.INTEGER })
  declare ingresoPorActividadIce: number | null;

  @Column({ type: DataType.STRING })
  declare nombreRazonSocial: string | null;

  @Column({ type: DataType.STRING })
  declare tipoDeNegocio: string | null;

  @Column({ type: DataType.INTEGER })
  declare ingresoPorActividadFinanciera: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoDeInstrumentoId: number | null;

  @Column({ type: DataType.STRING })
  declare especifiqueInstrumento: string | null;

  @Column({ type: DataType.INTEGER })
  declare ingresoPorServiciosProfesionales: number | null;

  @Column({ type: DataType.STRING })
  declare tipoDeServicio: string | null;

  @Column({ type: DataType.INTEGER })
  declare ingresoPorEnajenacionBienes: number | null;

  // En la migración vieja es string (guarda el id del tipo de bien enajenado).
  @Column({ type: DataType.STRING })
  declare tipoDeBienId: string | null;

  @Column({ type: DataType.INTEGER })
  declare ingresoOtrosNoConsiderados: number | null;

  @Column({ type: DataType.STRING })
  declare tipoDeIngresoNoConsiderado: string | null;

  @Column({ type: DataType.INTEGER })
  declare ingresoNeto: number | null;

  @Column({ type: DataType.INTEGER })
  declare ingresoNetoPareja: number | null;

  @Column({ type: DataType.INTEGER })
  declare totalIngresosDeclarantePareja: number | null;

  @Column({ type: DataType.TEXT })
  declare observaciones: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;
}
