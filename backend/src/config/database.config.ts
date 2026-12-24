import { registerAs } from '@nestjs/config';

const POOL_MAX_DEFECTO = 5;
const POOL_MIN_DEFECTO = 0;
const POOL_ACQUIRE_MS_DEFECTO = 60000;
const POOL_IDLE_MS_DEFECTO = 10000;

// Entero > 0 de la variable de entorno dada, o el valor por defecto si no lo es.
function enteroPositivo(valor: string | undefined, defecto: number): number {
  const n = parseInt(valor ?? '', 10);
  return Number.isInteger(n) && n > 0 ? n : defecto;
}

// Entero >= 0 de la variable de entorno dada, o el valor por defecto si no lo es.
function enteroNoNegativo(valor: string | undefined, defecto: number): number {
  const n = parseInt(valor ?? '', 10);
  return Number.isInteger(n) && n >= 0 ? n : defecto;
}

export default registerAs('database', () => ({
  main: {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT ?? '3306', 10),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
  },
  declaranet: {
    host: process.env.DB_DECLARANET_HOST,
    port: parseInt(process.env.DB_DECLARANET_PORT ?? '3306', 10),
    username: process.env.DB_DECLARANET_USERNAME,
    password: process.env.DB_DECLARANET_PASSWORD,
    database: process.env.DB_DECLARANET_DATABASE,
  },
  // Tamaño del pool de conexiones de Sequelize, igual para ambas bases.
  pool: {
    max: enteroPositivo(process.env.DB_POOL_MAX, POOL_MAX_DEFECTO),
    min: enteroNoNegativo(process.env.DB_POOL_MIN, POOL_MIN_DEFECTO),
    acquire: enteroPositivo(
      process.env.DB_POOL_ACQUIRE_MS,
      POOL_ACQUIRE_MS_DEFECTO,
    ),
    idle: enteroPositivo(process.env.DB_POOL_IDLE_MS, POOL_IDLE_MS_DEFECTO),
  },
  // Registro de cada consulta SQL. Apagado por defecto: las consultas llevan datos
  // personales y no deben quedar en la bitácora del contenedor en producción. Se puede
  // encender con DB_LOG=true solo para depurar en local.
  logQueries: process.env.DB_LOG === 'true',
}));
