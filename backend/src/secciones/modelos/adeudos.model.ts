import { Table, Column, Model, DataType } from 'sequelize-typescript';

// adeudos_pasivos del sistema viejo (sin softDeletes en la migración, pero el modelo viejo
// tampoco lo usa: la baja de un registro no enviado lo borra de verdad).
@Table({
  tableName: 'adeudos_pasivos',
  underscored: true,
  timestamps: true,
  paranoid: false,
})
export class AdeudoPasivo extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare declaracionId: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare titularAdeudoId: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoAdeudoId: number;

  @Column({ type: DataType.STRING })
  declare especifiqueAdeudo: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare codeudorId: number | null;

  @Column({ type: DataType.STRING })
  declare nombreCodeudor: string | null;

  @Column({ type: DataType.STRING })
  declare rfcCodeudor: string | null;

  @Column({ type: DataType.STRING })
  declare numeroCuenta: string;

  @Column({ type: DataType.DATEONLY })
  declare fechaAdquisicion: string;

  @Column({ type: DataType.INTEGER })
  declare montoAdeudo: number;

  // tipo_monedas.id (la columna se llama tipo_moneda).
  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoMoneda: number;

  @Column({ type: DataType.INTEGER })
  declare saldoInsoluto: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOtorganteId: number;

  @Column({ type: DataType.STRING })
  declare nombreOtorgante: string | null;

  @Column({ type: DataType.STRING })
  declare rfcOtorgante: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare ubicacionAdeudoId: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare entidadFederativa: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare paisId: number | null;

  @Column({ type: DataType.TEXT })
  declare aclaracionesObservaciones: string | null;

  @Column({ type: DataType.INTEGER })
  declare plazoMeses: number | null;

  // Variación del saldo (p. ej. "-20%") respecto al saldo de la declaración enviada.
  @Column({ type: DataType.STRING })
  declare porcentaje: string | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare motivoBajasId: number | null;

  @Column({ type: DataType.TEXT })
  declare motivoBaja: string | null;
}

// Saldo de referencia (el de la declaración ya enviada) para calcular el porcentaje de cambio.
@Table({
  tableName: 'adeudo_pasivos_cuenta_saldos',
  underscored: true,
  timestamps: true,
})
export class AdeudoPasivoCuentaSaldo extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare adeudoPasivoId: number;

  @Column({ type: DataType.STRING })
  declare saldo: string | null;
}
