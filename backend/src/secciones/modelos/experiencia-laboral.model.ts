import { Table, Column, Model, DataType } from 'sequelize-typescript';

// experiencias_laborales: polimórfica (experienciable_id + experienciable_type). Cuelga de la
// declaración ('App\Declaracion') o del empleo del declarante ('App\DatoEmpleoDeclarante', el
// "otro empleo"). Su columna de motivo de baja es motivo_baja_id.
@Table({
  tableName: 'experiencias_laborales',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class ExperienciaLaboral extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare experienciableId: number | null;

  @Column({ type: DataType.STRING })
  declare experienciableType: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare ambitoSectorId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare sectorId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare nivelOrdenGobiernoId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare ambitoPublicoId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare lugaresUbicacionId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare regimenFiscalId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare respuestaHonorariosId: number | null;

  @Column({ type: DataType.STRING })
  declare nombreEmpresa: string | null;

  @Column({ type: DataType.STRING })
  declare rfc: string | null;

  @Column({ type: DataType.STRING })
  declare area: string | null;

  @Column({ type: DataType.STRING })
  declare puesto: string | null;

  @Column({ type: DataType.DATEONLY })
  declare fechaEgreso: string | null;

  @Column({ type: DataType.DATEONLY })
  declare fechaIngreso: string | null;

  @Column({ type: DataType.TEXT })
  declare observaciones: string | null;

  @Column({ type: DataType.STRING })
  declare entePublico: string | null;

  @Column({ type: DataType.STRING })
  declare areaAdscripcion: string | null;

  @Column({ type: DataType.STRING })
  declare cargoComision: string | null;

  // Sí: la columna del sistema viejo se llama "funcion_pricipal" (con la errata).
  @Column({ type: DataType.TEXT })
  declare funcionPricipal: string | null;

  @Column({ type: DataType.STRING })
  declare especifiqueOtroSector: string | null;

  @Column({ type: DataType.STRING })
  declare nivel: string | null;

  @Column({ type: DataType.STRING })
  declare telefonoOficina: string | null;

  @Column({ type: DataType.STRING })
  declare extension: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare motivoBajaId: number | null;

  @Column({ type: DataType.TEXT })
  declare motivoBaja: string | null;
}
