import { Table, Column, Model, DataType } from 'sequelize-typescript';

// ingresos_netos: un registro por declaración (FK declaracion_id).
@Table({
  tableName: 'ingresos_netos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class IngresoNeto extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare declaracionId: number;

  @Column({ type: DataType.DOUBLE })
  declare ingresoMensualPublico: number | null;

  @Column({ type: DataType.DOUBLE })
  declare ingresoPorActividadIce: number | null;

  @Column({ type: DataType.STRING })
  declare nombreRazonSocial: string | null;

  @Column({ type: DataType.STRING })
  declare tipoDeNegocio: string | null;

  @Column({ type: DataType.DOUBLE })
  declare ingresoPorActividadFinanciera: number | null;

  // FK al catálogo tipo_instrumentos (la columna se llama tipo_de_instrumento, sin _id).
  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoDeInstrumento: number | null;

  @Column({ type: DataType.STRING })
  declare especifiqueInstrumento: string | null;

  @Column({ type: DataType.DOUBLE })
  declare ingresoPorServiciosProfesionales: number | null;

  @Column({ type: DataType.STRING })
  declare tipoDeServicio: string | null;

  @Column({ type: DataType.DOUBLE })
  declare ingresoEnajenacion: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoBienEnajenadoId: number | null;

  @Column({ type: DataType.DOUBLE })
  declare ingresoOtros: number | null;

  @Column({ type: DataType.STRING })
  declare tipoDeIngreso: string | null;

  @Column({ type: DataType.DOUBLE })
  declare ingresoMensualSuma: number | null;

  @Column({ type: DataType.DOUBLE })
  declare ingresoMensualNeto: number | null;

  @Column({ type: DataType.DOUBLE })
  declare ingresoMensualNetoPareja: number | null;

  @Column({ type: DataType.DOUBLE })
  declare totalIngresosDeclarantePareja: number | null;

  @Column({ type: DataType.TEXT })
  declare aclaracionesObservaciones: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;
}
