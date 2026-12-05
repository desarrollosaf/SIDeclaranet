import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Tabla viajes de la base declaranet-v2 (sistema viejo). Filtra por declaracion_id.
@Table({
  tableName: 'viajes',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class Viaje extends Model {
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

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare motivoBajasId: number | null;

  @Column({ type: DataType.TEXT })
  declare motivoBaja: string | null;

  @Column({ type: DataType.STRING })
  declare nombrePariente: string | null;

  @Column({ type: DataType.STRING })
  declare primerApellido: string | null;

  @Column({ type: DataType.STRING })
  declare segundoApellido: string | null;

  @Column({ type: DataType.DATEONLY, field: 'cumpleaños_pariente' })
  declare cumpleanosPariente: string | null;

  @Column({ type: DataType.STRING })
  declare rfcPariente: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoResponsableId: number | null;

  @Column({ type: DataType.STRING })
  declare especifiqueOtroResponsable: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoTerceroId: number | null;

  @Column({ type: DataType.STRING })
  declare nombreTercero: string | null;

  @Column({ type: DataType.STRING })
  declare razonSocialTercero: string | null;

  @Column({ type: DataType.STRING })
  declare rfcTercero: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare ambitoTerceroId: number | null;

  @Column({ type: DataType.STRING })
  declare especifiqueAmbito: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare nivelGobiernoId: number | null;

  @Column({ type: DataType.STRING })
  declare nombreEntePublicoId: string | null;

  @Column({ type: DataType.STRING })
  declare nombreAdscripcion: string | null;

  @Column({ type: DataType.STRING })
  declare empleoCargo: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare sectorProductivoId: number | null;

  @Column({ type: DataType.STRING })
  declare especifiqueSector: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare lugarViajeId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare motivoViajeId: number | null;

  @Column({ type: DataType.STRING })
  declare especifiqueOtroMotivo: string | null;

  @Column({ type: DataType.INTEGER })
  declare montoViaje: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoMonedaId: number | null;

  @Column({ type: DataType.TEXT })
  declare observacionesViajes: string | null;
}
