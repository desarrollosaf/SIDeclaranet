import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createPool, Pool, RowDataPacket } from 'mysql2/promise';
import type { Fila } from './modelo';
import { PhpFloat, Valor } from './php';

interface DatosConexion {
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  database?: string;
}

// Tipos de columna de MySQL que PHP (mysqlnd) entrega como float.
const TIPO_FLOAT = 4;
const TIPO_DOUBLE = 5;

/**
 * Consultas de la API PDN con sentencias preparadas (protocolo binario), igual que PDO en
 * Laravel: enteros como número, DECIMAL como cadena, FLOAT/DOUBLE como flotante y fechas
 * como texto. Así los valores salen en el JSON con el mismo tipo que en el sistema anterior.
 */
@Injectable()
export class BdPdnService implements OnModuleDestroy {
  private readonly pools = new Map<string, Pool>();

  constructor(private readonly config: ConfigService) {}

  private pool(conexion: string): Pool {
    const existente = this.pools.get(conexion);
    if (existente) return existente;
    // 'mysql' (default de Laravel) = base declaranet; 'mysql2' = cddiputados.
    const clave =
      conexion === 'mysql2' ? 'database.main' : 'database.declaranet';
    const db = this.config.get<DatosConexion>(clave) ?? {};
    const pool = createPool({
      host: db.host,
      port: db.port,
      user: db.username,
      password: db.password,
      database: db.database,
      dateStrings: true,
      supportBigNumbers: true,
      bigNumberStrings: false,
      decimalNumbers: false,
      connectionLimit: 5,
      charset: 'utf8mb4',
      ...(this.config.get<string>('DB_ALLOW_PUBLIC_KEY_RETRIEVAL') === 'true'
        ? { allowPublicKeyRetrieval: true }
        : {}),
    });
    this.pools.set(conexion, pool);
    return pool;
  }

  readonly consulta = async (
    conexion: string,
    sql: string,
    params: Valor[],
  ): Promise<Fila[]> => {
    const [filas, campos] = await this.pool(conexion).execute<RowDataPacket[]>(
      sql,
      params as (string | number | boolean | null)[],
    );
    // INSERT/UPDATE no traen columnas ni filas.
    if (!Array.isArray(filas) || !campos) return [];
    const flotantes = campos
      .filter(
        (c) => c.columnType === TIPO_FLOAT || c.columnType === TIPO_DOUBLE,
      )
      .map((c) => c.name);
    return filas.map((f) => {
      const fila: Fila = {};
      for (const [k, v] of Object.entries(f)) {
        if (v === null || v === undefined) fila[k] = null;
        else if (flotantes.includes(k)) fila[k] = new PhpFloat(Number(v));
        else if (Buffer.isBuffer(v)) fila[k] = v.toString('latin1');
        else fila[k] = v as Valor;
      }
      return fila;
    });
  };

  async onModuleDestroy(): Promise<void> {
    await Promise.all([...this.pools.values()].map((p) => p.end()));
  }
}
