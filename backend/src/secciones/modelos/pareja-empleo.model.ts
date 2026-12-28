import { Table, Column, Model, DataType } from 'sequelize-typescript';

// experiencias_laborales del sistema viejo, en su uso polimórfico: empleos de la pareja
// ('App\DatosPareja') y dato laboral del dependiente económico ('App\DependienteEconomico').
// El motivo de baja se llama motivo_baja_id (no motivo_bajas_id) en esta tabla.
@Table({
  tableName: 'experiencias_laborales',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class ExperienciaLaboralPersona extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT })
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
  declare regimenFiscalId: number | null;

  @Column({ type: DataType.STRING })
  declare nombreEmpresa: string | null;

  @Column({ type: DataType.STRING })
  declare rfc: string | null;

  @Column({ type: DataType.STRING })
  declare puesto: string | null;

  @Column({ type: DataType.DATEONLY })
  declare fechaIngreso: string | null;

  @Column({ type: DataType.STRING })
  declare entePublico: string | null;

  @Column({ type: DataType.STRING })
  declare areaAdscripcion: string | null;

  @Column({ type: DataType.STRING })
  declare cargoComision: string | null;

  // Así se escribe la columna en el sistema viejo (sin la "n").
  @Column({ type: DataType.TEXT })
  declare funcionPricipal: string | null;

  @Column({ type: DataType.STRING })
  declare especifiqueOtroSector: string | null;

  // Texto del sector cuando es "otro" (lo usa el dependiente; la pareja usa especifiqueOtroSector).
  @Column({ type: DataType.STRING })
  declare sector: string | null;

  @Column({ type: DataType.INTEGER })
  declare salarioMensualNeto: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare respuestaProveedorId: number | null;

  // TINYINT como el sistema viejo: 1 = sí; 2 (alta) o 0 (edición) = no.
  @Column({ type: DataType.TINYINT })
  declare proveedorGobierno: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare motivoBajaId: number | null;

  @Column({ type: DataType.TEXT })
  declare motivoBaja: string | null;
}
