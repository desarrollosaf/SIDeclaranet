import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Catálogos de solo lectura de la base declaranet-v2 que usan las secciones.
// Los que traen deleted_at son paranoid para no ofrecer valores dados de baja.

@Table({
  tableName: 'situaciones_personales',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class SituacionPersonal extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'regimen_matrimoniales',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class RegimenMatrimonial extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'paises',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class Pais extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({ tableName: 'nacionalidades', underscored: true, timestamps: true })
export class Nacionalidad extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({ tableName: 'respuestas', underscored: true, timestamps: true })
export class Respuesta extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare respuesta: string;
}

@Table({ tableName: 'entidades', underscored: true, timestamps: true })
export class Entidad extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare entidad: string;
}

@Table({
  tableName: 'municipios',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class Municipio extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare municipio: string;

  @Column({ type: DataType.BIGINT.UNSIGNED })
  declare entidadId: number;
}

// Catálogo de motivos de baja de un registro ya enviado (id 4 = "otro", pide especificar).
@Table({
  tableName: 'motivo_bajas',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class MotivoBaja extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}
