import authConfig from './auth.config';

describe('auth.cookieSegura', () => {
  const entorno = { ...process.env };
  afterEach(() => {
    process.env = { ...entorno };
  });

  it.each([
    ['true', 'development', true],
    ['false', 'production', false],
    ['', 'production', true],
    ['', 'development', false],
  ])('COOKIE_SEGURA=%s con NODE_ENV=%s da %s', (valor, nodeEnv, esperado) => {
    process.env.COOKIE_SEGURA = valor;
    process.env.NODE_ENV = nodeEnv;
    expect(authConfig().cookieSegura).toBe(esperado);
  });
});
