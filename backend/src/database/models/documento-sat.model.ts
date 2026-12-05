import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Declaración fiscal (acuse del SAT) de una declaración: una fila por declaración.
// `ruta` es relativa a ARCHIVOS_DIR ("documentosat/<archivo>"), igual que en el sistema anterior.
@Table({ tableName: 'documento_sats', underscored: true, timestamps: true })
export class DocumentoSat extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.BIGINT.UNSIGNED, allowNull: false })
  declare declaracionId: number;

  // true = está obligado a presentar la declaración fiscal y sube el acuse.
  @Column({ type: DataType.BOOLEAN })
  declare requiereCargarEvidencia: boolean | null;

  @Column({ type: DataType.STRING })
  declare ruta: string | null;
}
