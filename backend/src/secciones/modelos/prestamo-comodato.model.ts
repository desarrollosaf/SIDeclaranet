import { Table, Column, Model, DataType } from 'sequelize-typescript';

// prestamo_comodatos del sistema viejo. Según tipo_bien_id (2 inmueble, 3 vehículo) cuelga
// un bien en bienes_inmuebles (inmuebleable 'App\PrestamoComodato', con su domicilio
// 'App\BienInmueble') o en vehiculos (vehiculosable 'App\PrestamoComodato').
@Table({
  tableName: 'prestamo_comodatos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class PrestamoComodato extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare declaracionId: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoBienId: number;

  @Column({ type: DataType.TEXT })
  declare observaciones: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare motivoBajasId: number | null;

  @Column({ type: DataType.TEXT })
  declare motivoBaja: string | null;
}

// bienes_inmuebles en su uso de préstamo: solo las columnas que captura ese formulario.
@Table({
  tableName: 'bienes_inmuebles',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class PrestamoInmueble extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT })
  declare inmuebleableId: number;

  @Column({ type: DataType.STRING })
  declare inmuebleableType: string;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoInmuebleId: number | null;

  // Texto cuando el tipo de inmueble es "otro".
  @Column({ type: DataType.STRING })
  declare tipoInmueble: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare ubicacionInmuebleId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;
}

// vehiculos en su uso de préstamo. Varias columnas del sistema viejo no siguen snake_case
// (tipoVehiculo_id, tipoDePersona, v_nombreFisica...), por eso cada una lleva su `field`.
@Table({
  tableName: 'vehiculos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class PrestamoVehiculo extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT, field: 'vehiculosable_id' })
  declare vehiculosableId: number;

  @Column({ type: DataType.STRING, field: 'vehiculosable_type' })
  declare vehiculosableType: string;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'tipoVehiculo_id' })
  declare tipoVehiculoId: number;

  @Column({ type: DataType.STRING, field: 'otroVehiculo' })
  declare otroVehiculo: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'tipoDePersona' })
  declare tipoDePersona: number;

  @Column({ type: DataType.STRING, field: 'v_nombreFisica' })
  declare vNombreFisica: string | null;

  @Column({ type: DataType.STRING, field: 'v_nombreMoral' })
  declare vNombreMoral: string | null;

  @Column({ type: DataType.STRING, field: 'v_rfcFisica' })
  declare vRfcFisica: string | null;

  @Column({ type: DataType.STRING, field: 'v_rfcMoral' })
  declare vRfcMoral: string | null;

  @Column({ type: DataType.STRING, field: 'v_marca' })
  declare vMarca: string | null;

  @Column({ type: DataType.STRING, field: 'v_modelo' })
  declare vModelo: string | null;

  @Column({ type: DataType.INTEGER, field: 'v_ano' })
  declare vAno: number | null;

  @Column({ type: DataType.STRING, field: 'v_num_serie' })
  declare vNumSerie: string | null;

  // País (texto) cuando el vehículo está registrado en el extranjero.
  @Column({ type: DataType.STRING, field: 'pais' })
  declare pais: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'lugar_registro' })
  declare lugarRegistro: number;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'entidades_id' })
  declare entidadesId: number | null;

  @Column({
    type: DataType.BIGINT.UNSIGNED,
    field: 'relacion_dueno_titular_id',
  })
  declare relacionDuenoTitularId: number | null;

  @Column({ type: DataType.STRING, field: 'especifique_relacion_titular' })
  declare especifiqueRelacionTitular: string | null;
}
