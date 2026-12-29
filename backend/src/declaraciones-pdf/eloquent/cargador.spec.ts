import { compilarBlade } from '../blade/blade';
import { Coleccion, Modelo } from '../blade/valores';
import { CargadorEloquent } from './cargador';
import { CATALOGO } from './catalogo';
import { CATALOGOS_FIJOS } from './catalogos-fijos';
import { relacionesUsadas, unirArboles } from './uso-relaciones';

type Fila = Record<string, unknown>;

/** Base falsa: responde por tabla; registra el SQL y los parámetros. */
function baseFalsa(tablas: Record<string, Fila[]>) {
  const llamadas: { sql: string; replacements: Record<string, unknown> }[] = [];
  const query = jest.fn(
    (sql: string, opciones: { replacements?: Record<string, unknown> }) => {
      if (sql.includes('information_schema')) {
        return Promise.resolve([
          { t: 'declaraciones', c: 'fecha_declaracion', d: 'date' },
          { t: 'declaraciones', c: 'created_at', d: 'timestamp' },
        ]);
      }
      llamadas.push({ sql, replacements: opciones.replacements ?? {} });
      const tabla = /FROM `(\w+)`/.exec(sql)?.[1] ?? '';
      return Promise.resolve(tablas[tabla] ?? []);
    },
  );
  return { query, llamadas };
}

describe('CargadorEloquent', () => {
  const crear = (
    principal: Record<string, Fila[]>,
    declaranet: Record<string, Fila[]>,
  ) => {
    const p = baseFalsa(principal);
    const d = baseFalsa(declaranet);
    return { cargador: new CargadorEloquent(p as never, d as never), p, d };
  };

  it('con varios acuses fiscales toma el de id mayor', async () => {
    const { cargador } = crear(
      {},
      {
        declaraciones: [{ id: 5 }],
        documento_sats: [
          { id: 1, declaracion_id: 5, ruta: 'viejo' },
          { id: 2, declaracion_id: 5, ruta: 'nuevo' },
        ],
      },
    );
    const declaracion = await cargador.buscar(
      'Declaracion',
      { id: 5 },
      { documentosat: {} },
    );
    expect(
      (declaracion?.leer('documentosat') as Modelo).atributos['ruta'],
    ).toBe('nuevo');
  });

  it('carga belongsTo, hasMany y morphOne con sus llaves y el borrado lógico', async () => {
    const { cargador, d } = crear(
      {},
      {
        tipo_movimientos_mcg: [{ id: 3, valor: 'MODIFICACIÓN' }],
        declaraciones: [
          {
            id: 5,
            servidor_publico_id: 1,
            tipo_movimiento_id: 3,
            fecha_declaracion: new Date(Date.UTC(2024, 2, 9)),
            created_at: new Date(Date.UTC(2024, 2, 9, 10, 5, 7)),
          },
        ],
        datos_curriculares: [
          { id: 9, curricular_id: 5, carrera_area: 'B' },
          { id: 8, curricular_id: 5, carrera_area: 'A' },
        ],
        domicilios: [{ id: 2, domiciliable_id: 5, calle: 'X' }],
      },
    );
    const declaracion = await cargador.buscar(
      'Declaracion',
      { id: 5, servidor_publico_id: 1 },
      { tipo_movimiento: {}, datos_curriculares: {}, domicilio: {} },
    );
    expect(declaracion).toBeInstanceOf(Modelo);
    // Las fechas llegan como texto, igual que con PDO.
    expect(declaracion?.atributos['fecha_declaracion']).toBe('2024-03-09');
    expect(declaracion?.atributos['created_at']).toBe('2024-03-09 10:05:07');
    const tipo = declaracion?.leer('tipo_movimiento') as Modelo;
    expect(tipo.atributos['valor']).toBe('MODIFICACIÓN');
    const hijos = declaracion?.leer('datos_curriculares');
    expect(hijos).toBeInstanceOf(Coleccion);
    expect((hijos as Modelo[]).map((h) => h.atributos['carrera_area'])).toEqual(
      ['B', 'A'],
    );
    expect((declaracion?.leer('domicilio') as Modelo).atributos['calle']).toBe(
      'X',
    );

    const sql = d.llamadas.map((l) => l.sql).join('\n');
    expect(sql).toContain(
      'FROM `declaraciones` WHERE `id` = :id AND `servidor_publico_id` = :servidor_publico_id AND `deleted_at` IS NULL',
    );
    expect(sql).toContain(
      'FROM `datos_curriculares` WHERE `curricular_id` IN (:valores) AND `curricular_type` = :tipoValor AND `deleted_at` IS NULL',
    );
    const morph = d.llamadas.find((l) => l.sql.includes('`domicilios`'));
    expect(morph?.replacements['tipoValor']).toBe('App\\Declaracion');
    expect(morph?.replacements['valores']).toEqual([5]);
    expect(sql).toContain(
      'FROM `tipo_movimientos_mcg` WHERE `id` IN (:valores) AND `deleted_at` IS NULL',
    );
  });

  it('sin fila queda null (uno) o colección vacía (varios) y no consulta con FK nula', async () => {
    const { cargador, d } = crear(
      {},
      {
        declaraciones: [
          { id: 5, servidor_publico_id: 1, tipo_movimiento_id: null },
        ],
      },
    );
    const declaracion = await cargador.buscar(
      'Declaracion',
      { id: 5 },
      { tipo_movimiento: {}, viajes: {}, pareja: {} },
    );
    expect(declaracion?.leer('tipo_movimiento')).toBeNull();
    expect(declaracion?.leer('pareja')).toBeNull();
    expect(declaracion?.leer('viajes')).toBeInstanceOf(Coleccion);
    expect(declaracion?.leer('viajes')).toHaveLength(0);
    expect(d.llamadas.some((l) => l.sql.includes('tipo_movimientos_mcg'))).toBe(
      false,
    );
  });

  it('el servidor y sus catálogos salen de la base principal', async () => {
    const { cargador, p, d } = crear(
      {
        servidores_publicos: [{ id: 1, nombre: 'ANA', tipo_dependencia: 2 }],
        tipo_dependencia: [{ id: 2, nombre: 'LEGISLATURA' }],
      },
      {},
    );
    const servidor = await cargador.buscar(
      'ServidorPublico',
      { id: 1 },
      { nombredependencia: {} },
    );
    expect(
      (servidor?.leer('nombreDependencia') as Modelo).atributos['nombre'],
    ).toBe('LEGISLATURA');
    expect(p.llamadas).toHaveLength(2);
    expect(d.llamadas).toHaveLength(0);
  });

  it('DatosPareja tiene la relación respuesta (¿Es dependiente económico?)', () => {
    expect(CATALOGO['DatosPareja'].relaciones['respuesta']).toMatchObject({
      tipo: 'belongsTo',
      destino: 'Respuesta',
      claveLocal: 'respuesta_dependiente_id',
      claveDestino: 'id',
    });
  });

  it('cada modelo usa su conexión: mysql2 declara declaranet y sin $connection va a la principal', async () => {
    const principales = Object.entries(CATALOGO)
      .filter(([, m]) => m.conexion === 'principal')
      .map(([clase]) => clase)
      .sort();
    expect(principales).toEqual([
      'Folio',
      'ServidorPublico',
      'TipoCorreo',
      'tipoDepartamento',
      'tipoDependencia',
      'tipoDireccion',
    ]);
    expect(CATALOGO['Declaracion'].conexion).toBe('declaranet');
    // Corregida a mano: el viejo lee «Sí»/«No» de declaranet-v2, no «Si» de cddiputados.
    expect(CATALOGO['Respuesta'].conexion).toBe('declaranet');
    // Igual aquí: «CONCLUSIÓN» con acento sale de declaranet.
    expect(CATALOGO['TipoMovimientoMCG'].conexion).toBe('declaranet');

    const { cargador, p, d } = crear(
      {
        tipo_movimientos_mcg: [{ id: 4, valor: 'CONCLUSION' }],
      },
      {
        declaraciones: [
          { id: 5, servidor_publico_id: 1, tipo_movimiento_id: 4 },
        ],
        tipo_movimientos_mcg: [{ id: 4, valor: 'CONCLUSIÓN' }],
      },
    );
    const declaracion = await cargador.buscar(
      'Declaracion',
      { id: 5 },
      { tipo_movimiento: {} },
    );
    const tipo = declaracion?.leer('tipo_movimiento') as Modelo;
    expect(tipo.atributos['valor']).toBe('CONCLUSIÓN');
    expect(d.llamadas.map((l) => l.sql).join()).toContain(
      'tipo_movimientos_mcg',
    );
    expect(p.llamadas.map((l) => l.sql).join()).not.toContain(
      'tipo_movimientos_mcg',
    );
  });

  it('devuelve null si la fila no existe y rechaza modelos o columnas fuera del catálogo', async () => {
    const { cargador } = crear({}, {});
    expect(await cargador.buscar('Declaracion', { id: 1 }, {})).toBeNull();
    await expect(cargador.buscar('Inventado', { id: 1 }, {})).rejects.toThrow(
      'Modelo sin catálogo',
    );
    await expect(
      cargador.buscar('Declaracion', { 'id; DROP': 1 }, {}),
    ).rejects.toThrow('Columna no válida');
  });
});

describe('relacionesUsadas', () => {
  const arbolDe = (fuente: string) =>
    relacionesUsadas(compilarBlade(fuente), {
      declaracion: 'Declaracion',
      servidor: 'ServidorPublico',
    });

  it('sigue las relaciones que alcanza la plantilla, también dentro de @foreach', () => {
    const { declaracion, servidor } = arbolDe(
      '@foreach($declaracion->bienes_inmuebles as $item) {{ $item->tipoInmueble->valor }} {{ $item->domicilio->entidad_domicilio->entidad }} @endforeach {{ $servidor->nombreDependencia->nombre }} {{ $declaracion->pais->valor }}',
    );
    expect(declaracion['bienes_inmuebles']['tipoinmueble']).toEqual({});
    expect(
      declaracion['bienes_inmuebles']['domicilio']['entidad_domicilio'],
    ).toEqual({});
    expect(declaracion['pais']).toEqual({});
    expect(servidor['nombredependencia']).toEqual({});
  });

  it('ignora atributos y avisa de los que no son relación', () => {
    const vistos: string[] = [];
    const { declaracion } = relacionesUsadas(
      compilarBlade(
        '{{ $declaracion->cargo }} {{ $declaracion->pareja->nada }}',
      ),
      { declaracion: 'Declaracion' },
      (clase, atributo) => vistos.push(`${clase}.${atributo}`),
    );
    expect(Object.keys(declaracion)).toEqual(['pareja']);
    expect(vistos).toEqual(['Declaracion.cargo', 'DatosPareja.nada']);
  });

  it('unirArboles combina ramas sin perder ninguna', () => {
    expect(unirArboles({ a: { b: {} } }, { a: { c: {} }, d: {} })).toEqual({
      a: { b: {}, c: {} },
      d: {},
    });
  });
});

describe('CargadorEloquent: catálogos en memoria', () => {
  /** Base falsa que sí filtra por los ids pedidos; `datos` se puede cambiar. */
  function base(datos: Record<string, Fila[]>) {
    const llamadas: { tabla: string; valores: unknown[] }[] = [];
    const estado = { falla: false };
    const query = jest.fn(
      (sql: string, opciones: { replacements?: Record<string, unknown> }) => {
        if (sql.includes('information_schema')) return Promise.resolve([]);
        const tabla = /FROM `(\w+)`/.exec(sql)?.[1] ?? '';
        const valores = (opciones.replacements?.['valores'] ?? []) as unknown[];
        llamadas.push({ tabla, valores });
        if (estado.falla && tabla === 'paises') {
          return Promise.reject(new Error('sin conexión'));
        }
        const filas = datos[tabla] ?? [];
        return Promise.resolve(
          sql.includes('WHERE `id` IN')
            ? filas.filter((f) => valores.map(String).includes(String(f['id'])))
            : filas,
        );
      },
    );
    const de = (tabla: string) => llamadas.filter((l) => l.tabla === tabla);
    return { query, llamadas, estado, de };
  }

  let ahora = 0;
  beforeEach(() => {
    ahora = 1_000_000;
    jest.spyOn(Date, 'now').mockImplementation(() => ahora);
  });
  afterEach(() => jest.restoreAllMocks());

  const crear = (datos: Record<string, Fila[]>) => {
    const d = base(datos);
    return {
      cargador: new CargadorEloquent(base({}) as never, d as never),
      datos,
      d,
    };
  };

  const declaraciones = (cargador: CargadorEloquent, ...paises: unknown[]) => {
    const modelos = paises.map(
      (pais_id, i) => new Modelo('Declaracion', { id: i + 1, pais_id }),
    );
    return cargador
      .cargarRelaciones(modelos, { pais: {} })
      .then(() => modelos.map((m) => m.leer('pais') as Modelo | null));
  };

  const PAISES = [
    { id: 1, valor: 'MÉXICO' },
    { id: 2, valor: 'PERÚ' },
  ];

  it('la segunda carga no consulta', async () => {
    const { cargador, d } = crear({ paises: PAISES });
    await declaraciones(cargador, 1, 2);
    const [a, b] = await declaraciones(cargador, '2', 1);
    expect(a?.atributos['valor']).toBe('PERÚ');
    expect(b?.atributos['valor']).toBe('MÉXICO');
    expect(d.de('paises')).toHaveLength(1);
  });

  it('pide solo los ids que faltan', async () => {
    const { cargador, d } = crear({ paises: PAISES });
    await declaraciones(cargador, 1);
    await declaraciones(cargador, 1, 2);
    expect(d.de('paises').map((l) => l.valores)).toEqual([[1], [2]]);
  });

  it('un id inexistente queda null y no se vuelve a pedir', async () => {
    const { cargador, d } = crear({ paises: PAISES });
    expect(await declaraciones(cargador, 99)).toEqual([null]);
    expect(await declaraciones(cargador, 99)).toEqual([null]);
    expect(d.de('paises')).toHaveLength(1);
  });

  it('vence a los 60 s y muestra el cambio del catálogo', async () => {
    const { cargador, d, datos } = crear({ paises: PAISES });
    await declaraciones(cargador, 1);
    datos['paises'] = [{ id: 1, valor: 'CHILE' }];
    ahora += 59_999;
    expect((await declaraciones(cargador, 1))[0]?.atributos['valor']).toBe(
      'MÉXICO',
    );
    ahora += 1;
    expect((await declaraciones(cargador, 1))[0]?.atributos['valor']).toBe(
      'CHILE',
    );
    expect(d.de('paises')).toHaveLength(2);
  });

  it('dos declaraciones no comparten Modelo ni relaciones; la fila va congelada', async () => {
    const { cargador } = crear({ paises: PAISES });
    const [a] = await declaraciones(cargador, 1);
    const [b] = await declaraciones(cargador, 1);
    expect(a).not.toBe(b);
    a?.relaciones.set('propia', 'x');
    expect(b?.relaciones.has('propia')).toBe(false);
    expect(Object.isFrozen(a?.atributos)).toBe(true);
  });

  it('las tablas de personas se consultan siempre', async () => {
    const { cargador, d } = crear({
      declaraciones: [{ id: 5 }],
      domicilios: [{ id: 2, domiciliable_id: 5 }],
    });
    for (let i = 0; i < 2; i++) {
      await cargador.buscar('Declaracion', { id: 5 }, { domicilio: {} });
    }
    expect(d.de('declaraciones')).toHaveLength(2);
    expect(d.de('domicilios')).toHaveLength(2);
  });

  it('si la consulta falla no se guarda nada', async () => {
    const { cargador, d } = crear({ paises: PAISES });
    d.estado.falla = true;
    await expect(declaraciones(cargador, 1)).rejects.toThrow('sin conexión');
    d.estado.falla = false;
    expect((await declaraciones(cargador, 1))[0]?.atributos['valor']).toBe(
      'MÉXICO',
    );
    expect(d.de('paises')).toHaveLength(2);
  });
});

describe('CATALOGOS_FIJOS', () => {
  const DE_PERSONAS = [
    'declaraciones',
    'servidores_publicos',
    'folios',
    'folios_intereses',
    'aclaraciones',
    'domicilios',
    'datos_curriculares',
    'datos_parejas',
    'dependientes_economicos',
    'experiencias_laborales',
    'bienes_inmuebles',
    'bienes_muebles',
    'vehiculos',
    'inversiones_cuentas',
    'adeudos_pasivos',
    'ingresos_netos',
    'documento_sats',
    'documento_sats_aclaracion',
    'envio_correos',
  ];

  it('cada clase existe, solo se alcanza por su llave y no es de personas', () => {
    const relaciones = Object.values(CATALOGO).flatMap((m) =>
      Object.values(m.relaciones),
    );
    for (const clase of CATALOGOS_FIJOS) {
      const meta = CATALOGO[clase];
      expect([clase, !!meta]).toEqual([clase, true]);
      expect(DE_PERSONAS).not.toContain(meta.tabla);
      const llegadas = relaciones.filter((r) => r.destino === clase);
      expect(llegadas.length).toBeGreaterThan(0);
      for (const r of llegadas) {
        expect(['belongsTo', 'hasOne']).toContain(r.tipo);
        expect([clase, r.claveDestino]).toEqual([clase, meta.pk]);
      }
    }
  });
});

describe('CargadorEloquent: pregunta previa de relaciones con filas', () => {
  /** Base falsa que entiende la pregunta previa: contesta las partes cuya tabla tiene filas. */
  function base(datos: Record<string, Fila[]>) {
    const previas: { sql: string; replacements: Record<string, unknown> }[] =
      [];
    const consultadas: string[] = [];
    const query = jest.fn(
      (sql: string, opciones: { replacements?: Record<string, unknown> }) => {
        if (sql.includes('information_schema')) return Promise.resolve([]);
        const tablas = [...sql.matchAll(/FROM `(\w+)`/g)].map((m) => m[1]);
        if (sql.includes('FROM DUAL')) {
          previas.push({ sql, replacements: opciones.replacements ?? {} });
          return Promise.resolve(
            tablas.flatMap((t, n) => (datos[t]?.length ? [{ n }] : [])),
          );
        }
        consultadas.push(tablas[0]);
        return Promise.resolve(datos[tablas[0]] ?? []);
      },
    );
    return { query, previas, consultadas };
  }

  const crear = (
    principal: Record<string, Fila[]>,
    declaranet: Record<string, Fila[]>,
  ) => {
    const p = base(principal);
    const d = base(declaranet);
    return { cargador: new CargadorEloquent(p as never, d as never), p, d };
  };

  const CUATRO = { viajes: {}, pareja: {}, domicilio: {}, donativos: {} };

  it('con 4 o más pregunta una vez y solo consulta las que tienen filas', async () => {
    const { cargador, d } = crear(
      {},
      { domicilios: [{ id: 2, domiciliable_id: 5, calle: 'X' }] },
    );
    const declaracion = new Modelo('Declaracion', { id: 5 });
    await cargador.cargarRelaciones([declaracion], CUATRO);

    expect(d.previas).toHaveLength(1);
    expect(d.consultadas).toEqual(['domicilios']);
    expect((declaracion.leer('domicilio') as Modelo).atributos['calle']).toBe(
      'X',
    );
    expect(declaracion.relaciones.get('pareja')).toBeNull();
    for (const nombre of ['viajes', 'donativos']) {
      expect(declaracion.leer(nombre)).toBeInstanceOf(Coleccion);
      expect(declaracion.leer(nombre)).toHaveLength(0);
    }
  });

  it('la pregunta lleva la misma condición que la consulta: tipo y borrado lógico', async () => {
    const { cargador, d } = crear({}, {});
    await cargador.cargarRelaciones(
      [new Modelo('Declaracion', { id: 5 })],
      CUATRO,
    );
    const { sql, replacements } = d.previas[0];
    expect(sql.split(' UNION ALL ')).toHaveLength(4);
    expect(sql).toContain(
      'SELECT 2 AS n FROM DUAL WHERE EXISTS (SELECT 1 FROM `domicilios` WHERE `domiciliable_id` IN (:valores2) AND `domiciliable_type` = :tipoValor2 AND `deleted_at` IS NULL)',
    );
    expect(replacements).toMatchObject({
      valores2: [5],
      tipoValor2: 'App\\Declaracion',
    });
  });

  it('con menos de 4 no pregunta', async () => {
    const { cargador, d } = crear({}, {});
    await cargador.cargarRelaciones([new Modelo('Declaracion', { id: 5 })], {
      viajes: {},
      pareja: {},
      domicilio: {},
    });
    expect(d.previas).toHaveLength(0);
    expect(d.consultadas).toHaveLength(3);
  });

  it('los catálogos no entran en la pregunta ni cuentan para el mínimo', async () => {
    const { cargador, d } = crear({}, {});
    const declaracion = () =>
      new Modelo('Declaracion', { id: 5, pais_id: 1, tipo_movimiento_id: 3 });
    await cargador.cargarRelaciones([declaracion()], {
      pais: {},
      tipo_movimiento: {},
      viajes: {},
      pareja: {},
      domicilio: {},
    });
    expect(d.previas).toHaveLength(0);

    await cargador.cargarRelaciones([declaracion()], { pais: {}, ...CUATRO });
    expect(d.previas[0].sql).not.toContain('paises');
  });

  it('cuenta y pregunta por separado en cada conexión', async () => {
    const { cargador, p, d } = crear({}, {});
    const declaracion = () => new Modelo('Declaracion', { id: 5 });
    // Cuatro en total, pero tres en declaranet y una en la principal: ninguna llega.
    await cargador.cargarRelaciones([declaracion()], {
      oficios: {},
      viajes: {},
      pareja: {},
      domicilio: {},
    });
    expect([...p.previas, ...d.previas]).toHaveLength(0);
    expect(p.consultadas).toEqual(['envio_correos']);

    await cargador.cargarRelaciones([declaracion()], {
      oficios: {},
      ...CUATRO,
    });
    expect(d.previas).toHaveLength(1);
    expect(d.previas[0].sql).not.toContain('envio_correos');
    expect(p.previas).toHaveLength(0);
    expect(p.consultadas).toEqual(['envio_correos', 'envio_correos']);
  });
});
