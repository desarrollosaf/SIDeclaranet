import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Vehículos de la base declaranet-v2 (polimórfico vehiculosable_id/type = declaración). Las columnas
// con nombre irregular llevan su field explícito; el tipo de operación es tipo_operaciones_id (plural).
@Table({
  tableName: 'vehiculos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class Vehiculo extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'vehiculosable_id' })
  declare vehiculosableId: number | null;

  @Column({ type: DataType.STRING, field: 'vehiculosable_type' })
  declare vehiculosableType: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'tipoVehiculo_id' })
  declare tipoVehiculoId: number | null;

  @Column({ type: DataType.STRING, field: 'otroVehiculo' })
  declare otroVehiculo: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'titular_id' })
  declare titularId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'tipoPersonaTercero' })
  declare tipoPersonaTercero: number | null;

  @Column({ type: DataType.STRING, field: 'bieniTerceroNombreF' })
  declare bieniTerceroNombreF: string | null;

  @Column({ type: DataType.STRING, field: 'bieniTerceroNombreM' })
  declare bieniTerceroNombreM: string | null;

  @Column({ type: DataType.STRING, field: 'bieniTerceroRfcF' })
  declare bieniTerceroRfcF: string | null;

  @Column({ type: DataType.STRING, field: 'bieniTerceroRfcM' })
  declare bieniTerceroRfcM: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'tipoDePersona' })
  declare tipoDePersona: number | null;

  @Column({ type: DataType.STRING, field: 'v_nombreFisica' })
  declare vNombreFisica: string | null;

  @Column({ type: DataType.STRING, field: 'v_nombreMoral' })
  declare vNombreMoral: string | null;

  @Column({ type: DataType.STRING, field: 'v_rfcFisica' })
  declare vRfcFisica: string | null;

  @Column({ type: DataType.STRING, field: 'v_rfcMoral' })
  declare vRfcMoral: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'relacion_id' })
  declare relacionId: number | null;

  @Column({ type: DataType.STRING, field: 'relacion_id_otro' })
  declare relacionIdOtro: string | null;

  @Column({ type: DataType.STRING, field: 'v_marca' })
  declare vMarca: string | null;

  @Column({ type: DataType.STRING, field: 'v_modelo' })
  declare vModelo: string | null;

  @Column({ type: DataType.INTEGER, field: 'v_ano' })
  declare vAno: number | null;

  @Column({ type: DataType.STRING, field: 'v_num_serie' })
  declare vNumSerie: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'lugar_registro' })
  declare lugarRegistro: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'entidades_id' })
  declare entidadesId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'pais_id' })
  declare paisId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'tipo_adquisicion_id' })
  declare tipoAdquisicionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'pago_id' })
  declare pagoId: number | null;

  @Column({ type: DataType.INTEGER, field: 'v_valor' })
  declare vValor: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'tipo_monedas_id' })
  declare tipoMonedasId: number | null;

  @Column({ type: DataType.DATEONLY, field: 'v_fecha' })
  declare vFecha: string | null;

  @Column({ type: DataType.TEXT, field: 'v_aclaraciones' })
  declare vAclaraciones: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'tipo_operaciones_id' })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BOOLEAN, field: 'enviado' })
  declare enviado: boolean | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'motivo_bajas_id' })
  declare motivoBajasId: number | null;

  @Column({ type: DataType.TEXT, field: 'motivo_baja' })
  declare motivoBaja: string | null;
}
