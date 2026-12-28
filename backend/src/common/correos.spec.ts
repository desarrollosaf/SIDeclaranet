import { enmascararCorreo, ocultarCorreos } from './correos';

describe('correos', () => {
  it('enmascara el correo', () => {
    expect(enmascararCorreo('juan@x.mx')).toBe('j***@x.mx');
    expect(enmascararCorreo('raro')).toBe('***');
  });

  it.each([
    ['para juan.perez@x.gob.mx.', 'para j***@x.gob.mx.'],
    ["'a@b.com'", "'a***@b.com'"],
    ['"Ana Ruiz" <ana@correo.com>', '"Ana Ruiz" <a***@correo.com>'],
    ['a@b.mx,otro@c.mx', 'a***@b.mx,o***@c.mx'],
    ["o'brien@x.com", 'o***@x.com'],
    [
      '/api/x?correo=ana%40correo.com&n=1',
      '/api/x?correo=a***%40correo.com&n=1',
    ],
    ["Duplicate entry 'ñandú@país.mx'", "Duplicate entry 'ñ***@país.mx'"],
  ])('oculta las direcciones de %s', (texto, esperado) => {
    expect(ocultarCorreos(texto)).toBe(esperado);
  });

  it('deja intacto lo que no es una dirección', () => {
    const texto =
      'at x (/app/node_modules/@nestjs/core/a.js) .pnpm/rxjs@7.8.2 @ a@ 40%';
    expect(ocultarCorreos(texto)).toBe(texto);
  });

  it('responde pronto con textos enormes', () => {
    const inicio = Date.now();
    for (const texto of [
      'a'.repeat(1_000_000),
      '%40'.repeat(300_000),
      'a@'.repeat(500_000),
      `a@${'.'.repeat(1_000_000)}`,
    ]) {
      ocultarCorreos(texto);
    }
    expect(Date.now() - inicio).toBeLessThan(5000);
  });
});
