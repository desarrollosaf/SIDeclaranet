import { versionDeclaracion } from './version-declaracion';

describe('versionDeclaracion', () => {
  it.each([26, 30, 43, 46, 50, '26', '43', '46', ' 40 '])(
    'nivel %p es completa',
    (nivel) => {
      expect(versionDeclaracion(nivel)).toBe('completa');
    },
  );

  it.each([0, 1, 25, 44, 45, '25', '44', '45'])(
    'nivel %p es reducida',
    (nivel) => {
      expect(versionDeclaracion(nivel)).toBe('reducida');
    },
  );

  it.each([null, undefined, '', 'abc'])('nivel %p es reducida', (nivel) => {
    expect(versionDeclaracion(nivel)).toBe('reducida');
  });
});
