'use strict';

// Periodos de aclaración configurables (en el sistema anterior estaban fijos en la vista
// del inicio: modificación con fecha_declaracion 2026-05-01, del 1 al 16 de junio de 2026).
// Sin pantalla de administración por ahora: se capturan por SQL.
const TABLA = 'periodos_aclaracion';
const INDICE = 'periodos_aclaracion_tipo_fechas_index';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(TABLA, {
      id: {
        type: Sequelize.BIGINT.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      tipo_movimiento_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      fecha_declaracion: { type: Sequelize.DATEONLY, allowNull: true },
      fecha_inicio: { type: Sequelize.DATEONLY, allowNull: false },
      fecha_fin: { type: Sequelize.DATEONLY, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: true },
      updated_at: { type: Sequelize.DATE, allowNull: true },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });
    await queryInterface.addIndex(
      TABLA,
      ['tipo_movimiento_id', 'fecha_inicio', 'fecha_fin'],
      { name: INDICE },
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable(TABLA);
  },
};
