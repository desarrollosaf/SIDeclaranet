'use strict';

// Declaración que escribió cada aclaración. La tabla vieja `aclaraciones` guarda el id del
// primer registro de la sección o, si está vacía, el de la declaración: ese número solo no
// dice de quién es. No se toca la tabla vieja; sin llave foránea (es MyISAM).
const TABLA = 'aclaraciones_origen';
const INDICE = 'aclaraciones_origen_declaracion_index';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      TABLA,
      {
        aclaracion_id: {
          type: Sequelize.BIGINT.UNSIGNED,
          primaryKey: true,
          allowNull: false,
          autoIncrement: false,
        },
        declaracion_id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: false,
        },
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
    // createTable no falla si ya existe; el índice sí, por eso se revisa antes.
    const indices = await queryInterface.showIndex(TABLA);
    if (!indices.some((i) => i.name === INDICE)) {
      await queryInterface.addIndex(TABLA, ['declaracion_id'], {
        name: INDICE,
      });
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable(TABLA);
  },
};
