import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Actividad laboral de un interés personal: fila de experiencias_laborales polimórfica
// (experienciable_type = 'App\InteresesPersonal'), como la guarda el sistema viejo.
@Table({
  tableName: 'experiencias_laborales',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class ActividadLaboralInteres extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare experienciableId: number;

  @Column({ type: DataType.STRING })
  declare experienciableType: string;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare ambitoSectorId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare nivelOrdenGobiernoId: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare ambitoPublicoId: number | null;

  @Column({ type: DataType.STRING })
  declare entePublico: string | null;

  @Column({ type: DataType.STRING })
  declare areaAdscripcion: string | null;

  @Column({ type: DataType.STRING })
  declare cargoComision: string | null;

  @Column({ type: DataType.TEXT })
  declare funcionPricipal: string | null;

  @Column({ type: DataType.DATEONLY })
  declare fechaIngreso: string | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoOperacionId: number | null;

  @Column({ type: DataType.BOOLEAN })
  declare enviado: boolean | null;
}
