import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { BdPdnService } from './bd-pdn.service';
import type { Fila } from './modelo';
import { PdnService } from './pdn.service';
import type { Valor } from './php';

const vacia = (sql: string): Fila[] =>
  sql.includes('count(*)') ? [{ aggregate: 0 }] : [];

function crear(tope?: string, responder: (sql: string) => Fila[] = vacia) {
  const consulta = jest.fn((_conexion: string, sql: string) =>
    Promise.resolve(responder(sql)),
  );
  const servicio = new PdnService(
    { consulta } as unknown as BdPdnService,
    { get: jest.fn().mockReturnValue(tope) } as unknown as ConfigService,
  );
  return { servicio, consulta };
}

const entrada = (limite: Valor) => (nombre: string) => {
  const datos: Record<string, Valor> = {
    limite_registros: limite,
    fechaCaptura: '2024-01-01',
  };
  return datos[nombre] ?? null;
};

const tamanoPagina = (cuerpo: string) =>
  (JSON.parse(cuerpo) as { pagination: { pageSize: number } }).pagination
    .pageSize;

const rechazo = (tope: number) => ({
  estado: 400,
  cuerpo: `{"code":"400","message":"limite_registros no puede ser mayor a ${tope}"}`,
});

describe('PdnService: tope de limite_registros', () => {
  beforeAll(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
  });
  afterAll(() => jest.restoreAllMocks());

  it('por encima del tope responde 400 sin consultar la base', async () => {
    for (const limite of ['501', 501, '9'.repeat(30)]) {
      const { servicio, consulta } = crear();
      await expect(servicio.exportar(entrada(limite), true)).resolves.toEqual(
        rechazo(500),
      );
      expect(consulta).not.toHaveBeenCalled();
    }
  });

  it('justo en el tope responde 200', async () => {
    const { servicio } = crear();
    const r = await servicio.exportar(entrada('500'), true);
    expect(r.estado).toBe(200);
    expect(tamanoPagina(r.cuerpo)).toBe(500);
  });

  it('respeta un tope configurado distinto', async () => {
    const { servicio } = crear('20');
    await expect(servicio.exportar(entrada('21'), true)).resolves.toEqual(
      rechazo(20),
    );
    expect((await servicio.exportar(entrada('20'), true)).estado).toBe(200);
  });

  it('con un tope inválido o vacío usa 500', async () => {
    for (const tope of ['abc', '0', '-1', '', '1.5', '9'.repeat(30)]) {
      const { servicio } = crear(tope);
      await expect(servicio.exportar(entrada('501'), true)).resolves.toEqual(
        rechazo(500),
      );
      expect((await servicio.exportar(entrada('500'), true)).estado).toBe(200);
    }
  });

  it('sin límite (o 0) sigue en 10, o en el tope si es menor', async () => {
    for (const limite of [null, '', '0']) {
      const r = await crear().servicio.exportar(entrada(limite), true);
      expect(tamanoPagina(r.cuerpo)).toBe(10);
    }
    const r = await crear('5').servicio.exportar(entrada(null), true);
    expect(tamanoPagina(r.cuerpo)).toBe(5);
  });
});

describe('PdnService: error al armar una declaración', () => {
  afterEach(() => jest.restoreAllMocks());

  it('registra el id de la declaración y conserva la respuesta 500', async () => {
    const warn = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    const { servicio } = crear(undefined, (sql) => {
      if (sql.includes('count(*)')) return [{ aggregate: 1 }];
      if (sql.startsWith('select * from `declaraciones`'))
        return [{ id: 77, servidor_publico_id: 1, tipo_movimiento_id: 3 }];
      // Un nivel de estudios que no existe en su catálogo hace fallar el armado.
      if (/\bfrom `datos_curriculares`/.test(sql))
        return [{ id: 1, declaracion_id: 77, nivel_id: 5 }];
      return [];
    });

    await expect(servicio.exportar(entrada('10'), true)).resolves.toEqual({
      estado: 500,
      cuerpo: '{"code":"500","message":"Error inesperado 1"}',
    });
    expect(warn).toHaveBeenCalledWith(
      'PDN: no se pudo armar la declaración 77',
    );
  });
});

describe('PdnService: contacto de la SESNA', () => {
  const conVariables = (variables: Record<string, string>) =>
    new PdnService(
      {} as BdPdnService,
      { get: (n: string) => variables[n] } as unknown as ConfigService,
    );
  let avisos: jest.SpyInstance;
  beforeEach(() => {
    avisos = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
  });
  afterEach(() => avisos.mockRestore());

  it('avisa al arrancar si la API está encendida y falta el contacto', () => {
    conVariables({ OAUTH_LLAVE_PUBLICA: '/llave' }).onModuleInit();
    expect(avisos).toHaveBeenCalledTimes(1);
  });

  it('no avisa con el contacto completo ni con la API apagada', () => {
    conVariables({
      OAUTH_LLAVE_PUBLICA: '/llave',
      PDN_CONTACTO_CORREO: 'contacto@ejemplo.com',
      PDN_CONTACTO_NOMBRE: 'Persona Ejemplo',
    }).onModuleInit();
    conVariables({}).onModuleInit();
    expect(avisos).not.toHaveBeenCalled();
  });
});
