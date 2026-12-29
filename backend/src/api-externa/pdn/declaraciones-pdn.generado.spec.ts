import { armarResultados } from './declaraciones-pdn.generado';
import { Contexto, Fila } from './modelo';
import { MODELOS } from './modelos.generado';
import { Coleccion, PhpArray, Valor, Variables, count, jsonPhp } from './php';

const CONTACTO = { correo: 'contacto@ejemplo.com', nombre: 'Persona Ejemplo' };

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
  await ctx.ejecutar(() => armarResultados(v, CONTACTO));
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

// Dos declaraciones de personas distintas en la misma página: la primera con préstamo de un
// vehículo (tipo_bien_id 3) y la segunda solo de un inmueble (tipo_bien_id 2).
async function armarPagina(ids: number[]): Promise<string[]> {
  const tabla = (modelo: string, relacion: string) =>
    MODELOS[MODELOS[modelo].relaciones[relacion].modelo].tabla;
  const datos: Record<string, Fila[]> = {
    prestamo_comodatos: [
      { id: 10, declaracion_id: 1, tipo_bien_id: 3, tipo_operacion_id: 1 },
      { id: 20, declaracion_id: 2, tipo_bien_id: 2, tipo_operacion_id: 1 },
    ],
    vehiculos: [
      {
        id: 100,
        vehiculosable_id: 10,
        vehiculosable_type: 'App\\PrestamoComodato',
        tipoVehiculo_id: 1,
        v_marca: 'Marca Ejemplo',
        v_modelo: 'Modelo Ejemplo',
        v_ano: '2000',
      },
    ],
    bienes_inmuebles: [
      {
        id: 200,
        inmuebleable_id: 20,
        inmuebleable_type: 'App\\PrestamoComodato',
        tipo_inmueble_id: 1,
      },
    ],
    [tabla('PrestamoComodato', 'tipoOperaciones')]: [
      { id: 1, valor: 'AGREGAR' },
    ],
    [tabla('Vehiculo', 'tipo_vehiculo')]: [
      { id: 1, clave: 'AUMOT', valor: 'AUTOMOVIL' },
    ],
    [tabla('BienInmueble', 'tipoInmueble')]: [
      { id: 1, clave: 'CASA', valor: 'CASA' },
    ],
    servidores_publicos: [{ id: 1, nivel_cargo: '26' }],
  };
  const consulta = (
    _conexion: string,
    sql: string,
    params: Valor[],
  ): Promise<Fila[]> => {
    const [, nombre, columna] = /from `(\w+)` where `(\w+)` in/.exec(sql)!;
    const morph = /`(\w+_type)` = \?/.exec(sql)?.[1];
    return Promise.resolve(
      (datos[nombre] ?? []).filter(
        (f) =>
          params.includes(f[columna]) &&
          (!morph || f[morph] === params[params.length - 1]),
      ),
    );
  };

  const ctx = new Contexto(MODELOS, consulta);
  const declaraciones = ids.map((id) =>
    ctx.nuevo('Declaracion', {
      id,
      servidor_publico_id: 1,
      tipo_movimiento_id: 3,
      estatus_declaracion_id: 3,
      obligado: 1,
      fecha_declaracion: '2024-01-01',
      // Fija: sin ella se usaría la hora actual y las dos corridas podrían diferir.
      fecha_envio: '2024-01-01 00:00:00',
      nivel_cargo: '26',
    }),
  );
  const resultado = await ctx.ejecutar(() => {
    const v = new Variables();
    v.escribir('titles', new Coleccion(declaraciones));
    v.escribir('temparray', new PhpArray());
    armarResultados(v, CONTACTO);
    return v.leer('temparrayMod') as PhpArray;
  });
  return ids.map((_, i) => jsonPhp(resultado.obtener(i)));
}

describe('armarResultados: datos de una declaración a otra', () => {
  it('la segunda no hereda el vehículo de la primera', async () => {
    const [primera, segunda] = await armarPagina([1, 2]);
    expect(primera).toContain('Marca Ejemplo');
    expect(segunda).not.toContain('Marca Ejemplo');
  });

  it('una declaración sale igual sola o junto con otra', async () => {
    const [, junta] = await armarPagina([1, 2]);
    const [sola] = await armarPagina([2]);
    expect(junta).toBe(sola);
  });
});
