import { armarResultados } from './declaraciones-pdn.generado';
import { Contexto, Fila } from './modelo';
import { MODELOS } from './modelos.generado';
import { Coleccion, PhpArray, Variables, count } from './php';

// Prueba del fallo heredado de bienes muebles: cuando la declaración tiene muebles pero
// ninguno a nombre del declarante (titular_bien_id != 1), el PHP original dejaba la variable
// sin valor y la API respondía 500. Ahora debe responder `ninguno: false` con la lista vacía,
// igual que la sección de vehículos.
//
// Se ejecuta el mismo `armarResultados` que usa la API en producción, con una función de
// consulta falsa que no toca ninguna base: devuelve los muebles indicados y una lista vacía
// para cualquier otra relación.
async function correr(muebles: Fila[]): Promise<Variables> {
  const consulta = (_conexion: string, sql: string): Promise<Fila[]> => {
    if (/\bbienes_muebles\b/.test(sql)) return Promise.resolve(muebles);
    // El servidor público aporta el nivel de cargo (regla completa/reducida).
    if (/\bservidores_publicos\b/.test(sql))
      return Promise.resolve([{ id: 1, nivel_cargo: '26' }]);
    return Promise.resolve([]);
  };

  const ctx = new Contexto(MODELOS, consulta);
  const declaracion = ctx.nuevo('Declaracion', {
    id: 1,
    servidor_publico_id: 1,
    tipo_movimiento_id: 3,
    estatus_declaracion_id: 3,
    obligado: 1,
    fecha_declaracion: '2024-01-01',
    nivel_cargo: '26',
  });
  const v = new Variables();
  v.escribir('titles', new Coleccion([declaracion]));
  v.escribir('temparray', new PhpArray());
  // ctx.ejecutar reintenta hasta cargar todas las relaciones; aquí todas vienen de la consulta falsa.
  await ctx.ejecutar(() => armarResultados(v));
  return v;
}

describe('armarResultados: bienes muebles', () => {
  it('con muebles pero ninguno del declarante responde ninguno:false y lista vacía, sin reventar', async () => {
    const v = await correr([{ id: 1, declaracion_id: 1, titular_bien_id: 2 }]);
    expect(v.leer('ninguno_muebles')).toBe(false);
    expect(count(v.leer('muebles'))).toBe(0);
  });

  it('sin muebles responde ninguno:true', async () => {
    const v = await correr([]);
    expect(v.leer('ninguno_muebles')).toBe(true);
  });
});
