import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Bienes inmuebles de la base declaranet-v2. Se ligan a la declaración con inmuebleable_id/type
// ('App\\Declaracion'); su domicilio vive en la tabla polimórfica domicilios ('App\\BienInmueble').
@Table({
  tableName: 'bienes_inmuebles',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BienInmueble extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare inmuebleableId: number | null;

  @Column({ type: DataType.STRING })
  declare inmuebleableType: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoInmuebleId: number | null;

  @Column({ type: DataType.STRING })
  declare tipoInmueble: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare titularId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoTerceroId: number | null;

  @Column({ type: DataType.STRING })
  declare nombreRazonTercero: string | null;

  @Column({ type: DataType.STRING })
  declare rfcTercero: string | null;

  @Column({ type: DataType.INTEGER })
  declare porcentajePropiedad: number | null;

  @Column({ type: DataType.INTEGER })
  declare superficieTerreno: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare unidadMedidaTerrenoId: number | null;

  @Column({ type: DataType.INTEGER })
  declare superficieConstruccion: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare unidadMedidaConstruccionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare formaAdquisicionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare formaPagoId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoTransmisorId: number | null;

  @Column({ type: DataType.STRING })
  declare nombreRazonTransmisor: string | null;

  @Column({ type: DataType.STRING })
  declare rfcTransmisor: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare relacionTransmisorId: number | null;

  @Column({ type: DataType.STRING })
  declare relacionTransmisor: string | null;

  @Column({ type: DataType.INTEGER })
  declare valorAdquisicion: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare valorConformeId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoMonedaId: number | null;

  @Column({ type: DataType.DATEONLY })
  declare fechaAdquisicion: string | null;

  @Column({ type: DataType.STRING })
  declare datosRegistro: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare ubicacionInmuebleId: number | null;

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
