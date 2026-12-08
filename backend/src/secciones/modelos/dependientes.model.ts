import { Table, Column, Model, DataType } from 'sequelize-typescript';

// dependientes_economicos del sistema viejo. Domicilio: tabla domicilios ('App\DependienteEconomico');
// dato laboral: experiencias_laborales ('App\DependienteEconomico'), una fila por dependiente.
@Table({
  tableName: 'dependientes_economicos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class DependienteEconomico extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare declaracionId: number;

  @Column({ type: DataType.STRING })
  declare nombre: string;

  @Column({ type: DataType.STRING })
  declare primerApellido: string;

  @Column({ type: DataType.STRING })
  declare segundoApellido: string | null;

  @Column({ type: DataType.DATEONLY })
  declare fechaNacimiento: string;

  @Column({ type: DataType.STRING })
  declare rfc: string | null;

  // Id de relacion_transmisores: así lo guarda el formulario viejo y así lo lee el PDF (la
  // migración 2021_04_15 lo apunta a parentesco_relaciones, pero los datos no lo siguen).
  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare relacionTransmisorId: number;

  // Texto cuando el parentesco es "otro".
  @Column({ type: DataType.STRING })
  declare relacionTransmisor: string | null;

  // ¿Es ciudadano extranjero? (extranjeros: 1 mexicano, 2 extranjero). Se llama lugar_ubicacion_id.
  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare lugarUbicacionId: number | null;

  @Column({ type: DataType.STRING })
  declare curp: string | null;

  // ¿Habita en el domicilio del declarante? (respuestas: 1 sí, 2 no).
  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare respuestaId: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare lugarResidenciaId: number | null;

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
