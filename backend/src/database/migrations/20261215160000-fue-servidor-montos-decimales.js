'use strict';

// En el sistema anterior los montos de fue_servidor_publicos eran INT y los centavos se perdían
// (MySQL redondeaba). Pasan a DECIMAL(15,2), igual de anchos que el resto de los montos.
// Los valores enteros existentes se conservan tal cual (15000 → 15000.00).
const TABLA = 'fue_servidor_publicos';
const MONTOS = [
  'remuneracion_neta',
  'otros_ingresos_total',
  'ingreso_por_actividad_ice',
  'ingreso_por_actividad_financiera',
  'ingreso_por_servicios_profesionales',
  'ingreso_por_enajenacion_bienes',
  'ingreso_otros_no_considerados',
  'ingreso_neto',
  'ingreso_neto_pareja',
  'total_ingresos_declarante_pareja',
];

module.exports = {
  async up(queryInterface, Sequelize) {
    for (const columna of MONTOS) {
      await queryInterface.changeColumn(TABLA, columna, {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: true,
      });
    }
  },

  // Volver a INT redondea los centavos capturados después de esta migración.
  async down(queryInterface, Sequelize) {
    for (const columna of MONTOS) {
      await queryInterface.changeColumn(TABLA, columna, {
        type: Sequelize.INTEGER,
        allowNull: true,
      });
    }
  },
};
