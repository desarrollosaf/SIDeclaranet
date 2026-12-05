import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Padrón de servidores públicos (cddiputados). Declaranet lo lee para validar el registro
// y mostrar el nombre en la sesión. La única escritura permitida (permiso de MySQL por
// columna) es marcar el registro: columnas registro, c_personal y updated_at.
@Table({
  tableName: 'servidores_publicos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class ServidorPublico extends Model {
  @Column({
    type: DataType.BIGINT.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  })
  declare id: number;

  @Column({ type: DataType.STRING, allowNull: false })
  declare nombre: string;

  @Column({ type: DataType.STRING, allowNull: false })
  declare primerApellido: string;

  @Column({ type: DataType.STRING })
  declare segundoApellido: string | null;

  @Column({ type: DataType.STRING })
  declare curp: string;

  @Column({ type: DataType.STRING })
  declare rfc: string;

  @Column({ type: DataType.STRING })
  declare homoclave: string;

  @Column({ type: DataType.STRING })
  declare cveIssemym: string;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoDependencia: number;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoDireccion: number | null;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare tipoDepartamento: number | null;

  // Correo personal con el que se registró (se llena al crear la cuenta).
  @Column({ type: DataType.STRING })
  declare cPersonal: string | null;

  @Column({ type: DataType.BOOLEAN })
  declare registro: boolean;

  // Solo lectura: nivel del cargo, respaldo de declaraciones.nivel_cargo.
  @Column({ type: DataType.STRING })
  declare nivelCargo: string | null;
}
