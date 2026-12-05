import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Catálogos de solo lectura (todos con deleted_at, columna `valor`) que usan las secciones de
// intereses (bloque A). El sufijo Ia evita chocar con modelos de igual nombre de otros bloques.

@Table({
  tableName: 'relacion_transmisores',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class RelacionTransmisorIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_participacions',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class TipoParticipacionIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'lugares_ubicacion',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class LugarUbicacionIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'sectores',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class SectorIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_sociedad',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class TipoSociedadIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_modalidad',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class TipoModalidadIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_relaciones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class TipoRelacionIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_instituciones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class TipoInstitucionIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'parentesco_relaciones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class ParentescoRelacionIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'nivel_orden_gobiernos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class NivelGobiernoIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_apoyos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class TipoApoyoIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'forma_recepciones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class FormaRecepcionIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_monedas',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class TipoMonedaIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;

  @Column({ type: DataType.STRING })
  declare clave: string;
}

@Table({
  tableName: 'tipo_representaciones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class TipoRepresentacionIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'regimen_fiscal',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class RegimenFiscalIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'lugar_donde_resides',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class LugarDondeResideIa extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}
