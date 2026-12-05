import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Catálogos de solo lectura de la base declaranet-v2 que usan las secciones de bienes
// (bienes inmuebles, vehículos, bienes muebles e inversiones). Todos traen deleted_at (paranoid).
// Se prefijan con "Bien" para no chocar con los modelos de otros bloques que apuntan a la misma tabla.

@Table({
  tableName: 'tipo_inmuebles',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BienTipoInmueble extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'titular_bienes',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BienTitularBien extends Model {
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
export class BienRegimenFiscal extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'forma_adquisiciones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BienFormaAdquisicion extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'forma_pagos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BienFormaPago extends Model {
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
export class BienRelacionTransmisor extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'valor_conforme_a_s',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BienValorConformeA extends Model {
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
export class BienTipoMoneda extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;

  @Column({ type: DataType.STRING })
  declare clave: string;
}

@Table({
  tableName: 'lugares_ubicacion',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BienLugarUbicacion extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'unidad_de_medidas',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BienUnidadMedida extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare clave: string;
}

@Table({
  tableName: 'tipo_vehiculos',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BienTipoVehiculo extends Model {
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
export class BienLugarRegistro extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_bien_bienes_muebles',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BienTipoBienMueble extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'tipo_inversiones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BienTipoInversion extends Model {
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
export class BienTitularInversion extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table({
  tableName: 'ubicacion_inversion',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BienUbicacionInversion extends Model {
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
export class BienTipoPersona extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

// Subtipos de inversión (descripción dependiente del tipo): la FK se llama tipoInversion_id.
@Table({
  tableName: 'sub_tipo_inversiones',
  underscored: true,
  timestamps: true,
  paranoid: true,
})
export class BienSubTipoInversion extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;

  @Column({ type: DataType.BIGINT.UNSIGNED, field: 'tipoInversion_id' })
  declare tipoInversionId: number;
}

export const CATALOGOS_BIENES = [
  BienTipoInmueble,
  BienTitularBien,
  BienRegimenFiscal,
  BienFormaAdquisicion,
  BienFormaPago,
  BienRelacionTransmisor,
  BienValorConformeA,
  BienTipoMoneda,
  BienLugarUbicacion,
  BienUnidadMedida,
  BienTipoVehiculo,
  BienLugarRegistro,
  BienTipoBienMueble,
  BienTipoInversion,
  BienTitularInversion,
  BienUbicacionInversion,
  BienTipoPersona,
  BienSubTipoInversion,
];
