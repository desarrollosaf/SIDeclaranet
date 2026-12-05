import { Column, DataType, Model, Table } from 'sequelize-typescript';

// Enlace de "Olvidé mi contraseña" (base declaranet-v2). Solo se guarda el hash del token.
@Table({
  tableName: 'restablecimientos_contrasena',
  underscored: true,
  timestamps: true,
})
export class RestablecimientoContrasena extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  /** users.id de la base principal (cddiputados); sin FK entre bases. */
  @Column({ type: DataType.BIGINT.UNSIGNED, allowNull: false })
  declare userId: number;

  @Column({ type: DataType.CHAR(64), allowNull: false })
  declare tokenHash: string;

  @Column({ type: DataType.DATE, allowNull: false })
  declare expiraEn: Date;

  @Column({ type: DataType.DATE, allowNull: true })
  declare usadoEn: Date | null;
}
