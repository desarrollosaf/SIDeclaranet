import {
  AlmacenTokensService,
  VIGENCIA_TOKEN_MS,
} from './almacen-tokens.service';

describe('AlmacenTokensService', () => {
  let servicio: AlmacenTokensService;

  beforeEach(() => {
    jest.useFakeTimers();
    servicio = new AlmacenTokensService();
  });

  afterEach(() => {
    servicio.onModuleDestroy();
    jest.useRealTimers();
  });

  it('crea tokens únicos en base64url', () => {
    const tokens = new Set(
      Array.from({ length: 50 }, () => servicio.crear(1, 2)),
    );
    expect(tokens.size).toBe(50);
    for (const token of tokens) expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('devuelve los datos antes de que expire', () => {
    const token = servicio.crear(10, 20);
    jest.advanceTimersByTime(VIGENCIA_TOKEN_MS - 1000);
    expect(servicio.obtener(token)).toMatchObject({
      declaracionId: 10,
      servidorPublicoId: 20,
    });
  });

  it('expira a los 7 minutos', () => {
    expect(VIGENCIA_TOKEN_MS).toBe(7 * 60_000);
    const token = servicio.crear(10, 20);
    jest.advanceTimersByTime(VIGENCIA_TOKEN_MS);
    expect(servicio.obtener(token)).toBeUndefined();
  });

  it('devuelve undefined para un token desconocido', () => {
    expect(servicio.obtener('no-existe')).toBeUndefined();
  });

  it('limpia los tokens vencidos y conserva los vigentes', () => {
    const viejo = servicio.crear(1, 1);
    jest.advanceTimersByTime(VIGENCIA_TOKEN_MS - 1000);
    const nuevo = servicio.crear(2, 2);
    jest.advanceTimersByTime(2000);
    servicio.limpiar();
    expect(servicio.obtener(viejo)).toBeUndefined();
    expect(servicio.obtener(nuevo)).toBeDefined();
  });

  it('limpia periódicamente tras iniciar el módulo', () => {
    const espia = jest.spyOn(servicio, 'limpiar');
    servicio.onModuleInit();
    jest.advanceTimersByTime(60_000);
    expect(espia).toHaveBeenCalledTimes(1);
  });
});
