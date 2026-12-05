import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Catálogos de solo lectura que usan las secciones de intereses (bloque B). El sufijo Ib evita
// chocar con modelos de igual nombre de otros bloques. Los que tienen deleted_at son paranoid.

@Table({
  tableName: 'tipo_beneficios',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class TipoBeneficioIb extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'beneficiarios_programas',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BeneficiarioProgramaIb extends Model {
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
export class SectorIb extends Model {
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
export class RegimenFiscalIb extends Model {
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
export class FormaRecepcionIb extends Model {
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
export class TipoMonedaIb extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;

  @Column({ type: DataType.STRING })
  declare clave: string;
}

@Table({
  tableName: 'tipo_relaciones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class TipoRelacionIb extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_participacion_fideicomisos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class TipoParticipacionFideicomisoIb extends Model {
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
export class LugarUbicacionIb extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_fideicomisos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class TipoFideicomisoIb extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_donativos',
  underscored: true,
  timestamps: true,
  paranoid: false,
})
export class TipoDonativoIb extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_titular_donativos',
  underscored: true,
  timestamps: true,
  paranoid: false,
})
export class TipoTitularDonativoIb extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'forma_recepcion_donativos',
  underscored: true,
  timestamps: true,
  paranoid: false,
})
export class FormaRecepcionDonativoIb extends Model {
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
export class ParentescoRelacionIb extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'ambitos_sectores',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class AmbitoSectorIb extends Model {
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
export class NivelOrdenGobiernoIb extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'ambito_publicos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class AmbitoPublicoIb extends Model {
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
export class TipoInstitucionIb extends Model {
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
export class TipoParticipacionIb extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_organizaciones_comunitarias',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class TipoOrganizacionIb extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare nombre: string;
}

@Table({
  tableName: 'tipo_colaboraciones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class TipoColaboracionIb extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare tipoColaboracion: string;
}

@Table({
  tableName: 'extranjeros',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class ExtranjeroIb extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'motivo_viajes',
  underscored: true,
  timestamps: true,
  paranoid: false,
})
export class MotivoViajeIb extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'ente_publicos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class EntePublicoIb extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}
