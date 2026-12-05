'use strict';

// Marca "Ninguno" por sección y declaración: el sistema viejo no guardaba nada al elegirlo.
// Sin llave foránea (las tablas viejas son MyISAM): el dueño se valida en el código.
const TABLA = 'secciones_ninguno';
const INDICE = 'secciones_ninguno_declaracion_seccion_unique';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      TABLA,
      {
        id: {
          type: Sequelize.BIGINT.UNSIGNED,
          primaryKey: true,
          autoIncrement: true,
        },
        declaracion_id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: false,
        },
        seccion: { type: Sequelize.STRING(50), allowNull: false },
        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        },
        updated_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        },
      },
      { engine: 'InnoDB', charset: 'utf8mb4' },
    );
    await queryInterface.addIndex(TABLA, ['declaracion_id', 'seccion'], {
      name: INDICE,
      unique: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable(TABLA);
  },
};
