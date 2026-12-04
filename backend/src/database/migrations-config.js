require('dotenv').config();

// Las migraciones aplican solo a la base propia de Declaranet.
// cddiputados (usuarios, servidores_publicos, roles) es de solo lectura y nunca se migra desde aquí.
const base = {
  host: process.env.DB_DECLARANET_HOST,
  port: parseInt(process.env.DB_DECLARANET_PORT ?? '3306', 10),
  username: process.env.DB_DECLARANET_USERNAME,
  password: process.env.DB_DECLARANET_PASSWORD,
  database: process.env.DB_DECLARANET_DATABASE,
  dialect: 'mysql',
};

module.exports = {
  development: base,
  test: base,
  production: base,
};
