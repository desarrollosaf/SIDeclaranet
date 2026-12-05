import { Table, Column, Model, DataType } from 'sequelize-typescript';

// clientes del sistema viejo (sección clientes-principales, modelo App\Clientes).
// motivo_bajas_id/motivo_baja no están en migraciones pero el controlador viejo los escribe
// (supuesto: existen). `pais` es texto libre (paises_id no se usa).
@Table({
  tableName: 'clientes',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class Cliente extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare respuestasId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoRelacionesId: number | null;

  @Column({ type: DataType.STRING })
  declare nombreEmpresa: string | null;

  @Column({ type: DataType.STRING })
  declare rfc: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare regimenFiscalId: number | null;

  @Column({ type: DataType.STRING })
  declare nombreCliente: string | null;

  @Column({ type: DataType.STRING })
  declare rfcCliente: string | null;

  @Column({ type: DataType.STRING })
  declare nombreClienteMoral: string | null;

  @Column({ type: DataType.STRING })
  declare rfcClienteMoral: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare sectoresId: number | null;

  @Column({ type: DataType.STRING })
  declare sectorEspecifique: string | null;

  @Column({ type: DataType.INTEGER })
  declare montoBeneficio: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare lugarDondeResidesId: number | null;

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
