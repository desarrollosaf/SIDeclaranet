import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Inversiones, cuentas bancarias y otros valores (tabla inversiones_cuentas, FK directa declaracion_id).
@Table({
  tableName: 'inversiones_cuentas',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class InversionCuenta extends Model {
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

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoDeInversionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare descripcionTipoInversionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare titularInversionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoDeTerceroId: number | null;

  @Column({ type: DataType.STRING })
  declare nombreDelTercero: string | null;

  @Column({ type: DataType.STRING })
  declare rfcTercero: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare ubicacionInversionId: number | null;

  @Column({ type: DataType.STRING })
  declare institucionRazonSocial: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare paisUbicacionCuentaId: number | null;

  @Column({ type: DataType.STRING })
  declare rfcTitular: string | null;

  @Column({ type: DataType.STRING })
  declare numeroCuentaPoliza: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoDeMonedaId: number | null;

  @Column({ type: DataType.DOUBLE })
  declare saldoALaFecha: number | null;

  @Column({ type: DataType.TEXT })
  declare aclaracionesObservaciones: string | null;

  @Column({ type: DataType.STRING })
  declare porcentaje: string | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare motivoBajasId: number | null;

  @Column({ type: DataType.TEXT })
  declare motivoBaja: string | null;
}

// Saldo inicial de una inversión ya enviada: base para calcular el porcentaje de incremento o
// decremento al modificarla (tabla inversiones_cuenta_saldo; su migración original está comentada).
@Table({
  tableName: 'inversiones_cuenta_saldo',
  underscored: true,
  timestamps: true,
})
export class InversionCuentaSaldo extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare inversionesCuentasId: number;

  @Column({ type: DataType.STRING })
  declare saldo: string | null;
}
