import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Catálogos de solo lectura (base declaranet-v2) que usan las secciones de personas:
// pareja, dependientes, adeudos y préstamo o comodato. Todos traen deleted_at (paranoid).
// Los nombres llevan el prefijo "Personas" para no chocar con los de otros bloques.

@Table({
  tableName: 'relacion_con_declarantes',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class PersonasRelacionConDeclarante extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'extranjeros',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class PersonasExtranjero extends Model {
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
export class PersonasLugarDondeReside extends Model {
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
export class PersonasAmbitoSector extends Model {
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
export class PersonasRegimenFiscal extends Model {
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
export class PersonasSector extends Model {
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
export class PersonasNivelOrdenGobierno extends Model {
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
export class PersonasAmbitoPublico extends Model {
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
export class PersonasParentescoRelacion extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'relacion_transmisores',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class PersonasRelacionTransmisor extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'titular_inversiones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class PersonasTitularInversion extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_adeudos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class PersonasTipoAdeudo extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_persona',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class PersonasTipoPersona extends Model {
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
export class PersonasLugarUbicacion extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_bien_enajenacion_bienes',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class PersonasTipoBienEnajenacion extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_vehiculos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class PersonasTipoVehiculo extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_inmuebles',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class PersonasTipoInmueble extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

// tipo_monedas: la clave (MXN, USD...) sirve para ofrecer primero el peso mexicano.
@Table({
  tableName: 'tipo_monedas',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class PersonasTipoMoneda extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare clave: string;

  @Column({ type: DataType.STRING })
  declare valor: string;
}
