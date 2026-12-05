import { Table, Column, Model, DataType } from 'sequelize-typescript';

// dato_empleo_declarantes: un registro por declaración (FK declaracion_id). Solo se guardan las
// columnas que el formulario viejo enviaba (los campos de solo lectura no se enviaban).
@Table({
  tableName: 'dato_empleo_declarantes',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class DatoEmpleo extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare declaracionId: number;

  @Column({ type: DataType.TEXT })
  declare funcionPrincipal: string | null;

  @Column({ type: DataType.STRING })
  declare telefonoOficina: string | null;

  @Column({ type: DataType.STRING })
  declare extension: string | null;

  @Column({ type: DataType.STRING })
  declare calle: string | null;

  @Column({ type: DataType.STRING })
  declare numeroExterior: string | null;

  @Column({ type: DataType.STRING })
  declare numeroInteriorPiso: string | null;

  @Column({ type: DataType.STRING })
  declare coloniaLocalidad: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare municipioId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare entidadFederativaId: number | null;

  @Column({ type: DataType.STRING })
  declare codigoPostal: string | null;

  @Column({ type: DataType.TEXT })
  declare aclaraciones: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare respuestaId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;
}
