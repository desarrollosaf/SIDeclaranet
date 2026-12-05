import { Table, Column, Model, DataType } from 'sequelize-typescript';

// Catálogos de las secciones patrimoniales (conexión 'declaranet'). Todos guardan su texto en
// la columna `valor`; solo se leen id y valor.
const opciones = (tableName: string) => ({
  tableName,
  underscored: true,
  timestamps: false,
});

@Table(opciones('niveles'))
export class Nivel extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table(opciones('estatus'))
export class EstatusEstudio extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table(opciones('documentos_obtenidos'))
export class DocumentoObtenido extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table(opciones('lugares_ubicacion'))
export class LugarUbicacion extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table(opciones('nivel_orden_gobiernos'))
export class NivelOrdenGobierno extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table(opciones('ambito_publicos'))
export class AmbitoPublico extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table(opciones('ambitos_sectores'))
export class AmbitoSector extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table(opciones('sectores'))
export class Sector extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table(opciones('regimen_fiscal'))
export class RegimenFiscal extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table(opciones('tipo_instrumentos'))
export class TipoInstrumento extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

@Table(opciones('tipo_bien_enajenacion_bienes'))
export class TipoBienEnajenacion extends Model {
  @Column({ type: DataType.BIGINT.UNSIGNED, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING })
  declare valor: string;
}

export const CATALOGOS_PATRIMONIAL = [
  Nivel,
  EstatusEstudio,
  DocumentoObtenido,
  LugarUbicacion,
  NivelOrdenGobierno,
  AmbitoPublico,
  AmbitoSector,
  Sector,
  RegimenFiscal,
  TipoInstrumento,
  TipoBienEnajenacion,
];
