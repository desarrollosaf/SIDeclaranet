import type { Sequelize } from 'sequelize-typescript';
import { DESTINOS_ACLARACION } from './destinos-aclaracion';
import { aclaracionesPropias, elegirDueno } from './duenos-aclaracion';

const D = 1;
const O = 2;

describe('elegirDueno', () => {
  const candidata = (id: number, fechas: string) => {
    const [fechaEnvio, fechaEnvioAclaracion] = fechas
      .split('/')
      .map((f) => (f === 'null' ? null : f));
    return { id, fechaEnvio, fechaEnvioAclaracion };
  };

  // Casos reales: fecha, D (envío/aclaración), O (envío/aclaración) y dueña.
  it.each([
    ['2022-07-05', '2021-10-28/2022-07-05', 'null/null', D],
    ['2024-06-20', '2024-06-20/2024-06-20', '2023-05-15/null', D],
    ['2024-06-17', '2024-05-24/null', '2024-06-05/2024-06-20', O],
    ['2023-05-29', '2023-10-16/null', '2023-05-17/null', O],
    ['2023-04-12', '2024-05-20/null', '2023-04-12/null', O],
    ['2024-07-01', '2023-05-17/null', '2024-05-25/2024-07-01', O],
  ])('%s con D %s y O %s', (fecha, d, o, dueno) => {
    expect(
      elegirDueno({
        fecha,
        origen: null,
        declaracion: candidata(D, d),
        registro: candidata(O, o),
      }),
    ).toBe(dueno);
  });

  it('el origen anotado manda sobre las fechas', () => {
    expect(
      elegirDueno({
        fecha: '2024-06-17',
        origen: D,
        declaracion: candidata(D, 'null/null'),
        registro: candidata(O, '2024-06-05/2024-06-20'),
      }),
    ).toBe(D);
  });

  it('con una sola candidata es ella, y sin ninguna nadie', () => {
    const base = { fecha: null, origen: null };
    const d = candidata(D, 'null/null');
    expect(elegirDueno({ ...base, declaracion: d, registro: null })).toBe(D);
    expect(elegirDueno({ ...base, declaracion: null, registro: d })).toBe(D);
    expect(
      elegirDueno({ ...base, declaracion: null, registro: null }),
    ).toBeNull();
  });

  it('sin pistas o empatadas gana la del registro', () => {
    const empate = '2024-01-01/null';
    expect(
      elegirDueno({
        fecha: '2024-02-01',
        origen: null,
        declaracion: candidata(D, empate),
        registro: candidata(O, empate),
      }),
    ).toBe(O);
    expect(
      elegirDueno({
        fecha: null,
        origen: null,
        declaracion: candidata(D, empate),
        registro: candidata(O, 'null/null'),
      }),
    ).toBe(O);
  });
});

describe('aclaracionesPropias', () => {
  const vehiculos = DESTINOS_ACLARACION['vehiculos'];
  const fila = (datos: Record<string, unknown>) => ({
    id: 10,
    tipo: 'App\\Vehiculo',
    aclaracionable_id: 50,
    observaciones: 'x',
    fecha_aclaracion: '2024-06-17 10:00:00',
    creada: '2024-06-17',
    de_registro: 0,
    origen: null,
    ...datos,
  });
  const base = (
    filas: unknown[],
    declaraciones: unknown[] = [],
    duenas: unknown[] = [],
  ) => {
    const query = jest.fn((sql: string) => {
      if (sql.includes('FROM aclaraciones a')) return Promise.resolve(filas);
      return Promise.resolve(
        sql.includes('JOIN declaraciones o') ? duenas : declaraciones,
      );
    });
    return { query, sequelize: { query } as unknown as Sequelize };
  };

  it('prefiere la de un registro a la del respaldo', async () => {
    const { sequelize } = base([
      fila({ id: 1, observaciones: 'RESPALDO', origen: 50 }),
      fila({ id: 2, aclaracionable_id: 72, de_registro: 1, origen: 50 }),
      fila({ id: 3, aclaracionable_id: 71, de_registro: 1, origen: 50 }),
    ]);
    const propias = await aclaracionesPropias(sequelize, 50, [vehiculos]);
    expect(propias.get('VEHICULOS')?.id).toBe(3);
  });

  it('descarta las ajenas con las fechas de las dos candidatas', async () => {
    const declaracion = {
      id: 50,
      fecha_envio: '2024-05-24',
      fecha_envio_aclaracion: null,
    };
    const duena = {
      registro_id: 50,
      id: 7,
      fecha_envio: '2024-06-05',
      fecha_envio_aclaracion: '2024-06-20',
    };
    const { sequelize, query } = base([fila({})], [declaracion], [duena]);
    expect((await aclaracionesPropias(sequelize, 50, [vehiculos])).size).toBe(
      0,
    );
    expect(query).toHaveBeenCalledTimes(3);
  });

  it('sin secciones con respaldo hace una sola consulta', async () => {
    const { sequelize, query } = base([
      fila({ tipo: 'App\\Declaracion', de_registro: 1, origen: null }),
    ]);
    const propias = await aclaracionesPropias(sequelize, 50, [
      DESTINOS_ACLARACION['datos-generales'],
    ]);
    expect(propias.get('DATOS GENERALES')?.observaciones).toBe('x');
    expect(query).toHaveBeenCalledTimes(1);
  });
});
