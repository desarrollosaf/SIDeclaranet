'use strict';

// Índices que le faltan a las tablas viejas para armar la vista de una declaración.
// Solo agregan índices: no cambian columnas ni datos.
const INDICES = [
  {
    tabla: 'experiencias_laborales',
    columnas: ['experienciable_id', 'experienciable_type'],
    nombre: 'experiencias_laborales_experienciable_index',
  },
  {
    tabla: 'bienes_inmuebles',
    columnas: ['inmuebleable_id', 'inmuebleable_type'],
    nombre: 'bienes_inmuebles_inmuebleable_index',
  },
  {
    tabla: 'vehiculos',
    columnas: ['vehiculosable_id', 'vehiculosable_type'],
    nombre: 'vehiculos_vehiculosable_index',
  },
  {
    tabla: 'declaraciones',
    columnas: ['servidor_publico_id'],
    nombre: 'declaraciones_servidor_publico_index',
  },
  {
    tabla: 'folios_intereses',
    columnas: ['declaracion_id'],
    nombre: 'folios_intereses_declaracion_index',
  },
];

async function existe(queryInterface, tabla, nombre) {
  const indices = await queryInterface.showIndex(tabla);
  return indices.some((i) => i.name === nombre);
}

module.exports = {
  async up(queryInterface) {
    for (const { tabla, columnas, nombre } of INDICES) {
      // Se revisa antes para poder reanudar: MyISAM no deshace lo ya creado.
      if (await existe(queryInterface, tabla, nombre)) continue;
      await queryInterface.addIndex(tabla, columnas, { name: nombre });
    }
  },

  async down(queryInterface) {
    for (const { tabla, nombre } of INDICES) {
      if (await existe(queryInterface, tabla, nombre)) {
        await queryInterface.removeIndex(tabla, nombre);
      }
    }
  },
};
