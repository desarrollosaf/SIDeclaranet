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
    process.env.JWT_SECRET = 'x'.repeat(32);
    process.env.COOKIE_SEGURA = valor;
    process.env.NODE_ENV = nodeEnv;
    expect(authConfig().cookieSegura).toBe(esperado);
  });
});

describe('auth.jwtSecret', () => {
  const entorno = { ...process.env };
  afterEach(() => {
    process.env = { ...entorno };
  });

  it.each([undefined, '', 'x'.repeat(31), ' '.repeat(40)])(
    'en producción no arranca con la llave %p',
    (llave) => {
      process.env.NODE_ENV = 'production';
      if (llave === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = llave;
      expect(() => authConfig()).toThrow('al menos 32 caracteres');
    },
  );

  it('acepta una de 32 en producción y una corta en desarrollo', () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = 'x'.repeat(32);
    expect(authConfig().jwtSecret).toHaveLength(32);
    process.env.NODE_ENV = 'development';
    process.env.JWT_SECRET = 'corta';
    expect(authConfig().jwtSecret).toBe('corta');
  });
});
