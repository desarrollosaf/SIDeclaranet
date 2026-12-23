import {
  PhpArray,
  PhpFloat,
  carbonFormato,
  comparar,
  igual,
  intval,
  jsonPhp,
} from './php';

// Valores esperados sacados de PHP 7.4 (el Declaranet anterior).
describe('reglas de PHP para la API PDN', () => {
  it('intval como PHP 7.4', () => {
    const casos: [string, number][] = [
      ['1e3', 1000],
      [' 12', 12],
      ['12 ', 12],
      ['1,234.50', 1],
      ['+5', 5],
      ['0x1A', 0],
      ['.9', 0],
      ['1.9e2', 190],
      ['\n5', 5],
      ['abc', 0],
      ['', 0],
      ['12abc', 12],
    ];
    for (const [entrada, esperado] of casos)
      expect(intval(entrada)).toBe(esperado);
    expect(intval(null)).toBe(0);
  });

  it('== y comparaciones flojas', () => {
    expect(igual(0, 'abc')).toBe(true);
    expect(igual('1e1', '10')).toBe(true);
    expect(igual(null, '0')).toBe(false);
    expect(igual(null, 0)).toBe(true);
    expect(comparar('12', 25) <= 0).toBe(true);
    expect(comparar('', 25) <= 0).toBe(true);
    expect(comparar(null, 25) <= 0).toBe(true);
    expect(comparar('26 ', 25) <= 0).toBe(false);
  });

  it('json_encode sin opciones (escapa / y unicode)', () => {
    expect(jsonPhp(PhpArray.lista(['a/b', 'Ñ é 😀', '\u0001']))).toBe(
      '["a\\/b","\\u00d1 \\u00e9 \\ud83d\\ude00","\\u0001"]',
    );
    expect(jsonPhp(new PhpFloat(10))).toBe('10');
    expect(jsonPhp(new PhpFloat(0.1 + 0.2))).toBe('0.30000000000000004');
    expect(jsonPhp(new PhpFloat(1e25))).toBe('1.0e+25');
    expect(jsonPhp(new PhpArray())).toBe('[]');
    expect(jsonPhp(PhpArray.de([['a', 1]]))).toBe('{"a":1}');
  });

  it('fecha de la PDN con el formato viejo (minutos = mes)', () => {
    expect(carbonFormato('2023-04-03 10:25:09', 'Y-m-d\\TH:m:s\\Z')).toBe(
      '2023-04-03T10:04:09Z',
    );
  });

  it('los arreglos se copian al asignarse (semántica de valor)', () => {
    const a = PhpArray.lista([1]);
    const b = PhpArray.lista([a]);
    a.agregar(2);
    expect(jsonPhp(b)).toBe('[[1]]');
  });
});
