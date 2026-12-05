'use strict';

// Enlaces de "Olvidé mi contraseña". El sistema anterior usaba cddiputados.password_resets
// (token en claro, compartida con otros sistemas); aquí vive en la base propia y solo se
// guarda el hash SHA-256 del token, con caducidad y uso único.
const TABLA = 'restablecimientos_contrasena';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(TABLA, {
      id: {
        type: Sequelize.BIGINT.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      token_hash: { type: Sequelize.CHAR(64), allowNull: false },
      expira_en: { type: Sequelize.DATE, allowNull: false },
      usado_en: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: true },
      updated_at: { type: Sequelize.DATE, allowNull: true },
    });
    await queryInterface.addIndex(TABLA, ['token_hash'], {
      name: 'restablecimientos_contrasena_token_hash_unique',
      unique: true,
    });
    await queryInterface.addIndex(TABLA, ['user_id'], {
      name: 'restablecimientos_contrasena_user_id_index',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable(TABLA);
  },
};
