import { seguridadMiddleware } from './seguridad.middleware';

const respuestaFalsa = () => {
  const h: Record<string, string> = {};
  const res = {
    setHeader: (k: string, v: string) => (h[k.toLowerCase()] = v),
  };
  return { res, h };
};

describe('seguridadMiddleware', () => {
  it('pone las cabeceras fijas', () => {
    const { res, h } = respuestaFalsa();
    const next = jest.fn();
    seguridadMiddleware({} as never, res as never, next);
    expect(next).toHaveBeenCalled();
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['x-frame-options']).toBe('DENY');
    expect(h['referrer-policy']).toBe('no-referrer');
    expect(h['cross-origin-resource-policy']).toBe('same-origin');
  });

  it.each([
    'application/json; charset=utf-8',
    'application/pdf',
    'text/html; charset=utf-8',
  ])('pone no-store a las respuestas %s', (tipo) => {
    const { res, h } = respuestaFalsa();
    seguridadMiddleware({} as never, res as never, jest.fn());
    res.setHeader('Content-Type', tipo);
    expect(h['cache-control']).toBe('no-store');
  });

  it('el Cache-Control que fije después un controlador gana', () => {
    const { res, h } = respuestaFalsa();
    seguridadMiddleware({} as never, res as never, jest.fn());
    res.setHeader('Cache-Control', 'private, max-age=60');
    expect(h['cache-control']).toBe('private, max-age=60');
  });
});
