import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Domicilios de la base declaranet-v2: tabla polimórfica del sistema viejo. Para el declarante,
// domiciliable_type es 'App\Declaracion' y domiciliable_id el id de la declaración.
@Table({
  tableName: 'domicilios',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class Domicilio extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare domiciliableId: number;

  @Column({ type: DataType.STRING })
  declare domiciliableType: string;

  @Column({ type: DataType.STRING })
  declare calle: string | null;

  @Column({ type: DataType.STRING })
  declare numExt: string | null;

  @Column({ type: DataType.STRING })
  declare numInt: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare asentamientoId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare entidadId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare municipioId: number | null;

  @Column({ type: DataType.STRING })
  declare municipio: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare paisId: number | null;

  @Column({ type: DataType.STRING })
  declare pais: string | null;

  @Column({ type: DataType.STRING })
  declare entidad: string | null;

  @Column({ type: DataType.STRING })
  declare codigoPostal: string | null;

  @Column({ type: DataType.STRING })
  declare observaciones: string | null;

  @Column({ type: DataType.STRING })
  declare colonia: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;
}
