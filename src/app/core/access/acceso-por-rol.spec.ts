import { puedeVer } from './acceso-por-rol';

describe('puedeVer', () => {
  it('cualquier usuario autenticado ve el inicio, con o sin rol', () => {
    expect(puedeVer(['Administrador'], 'inicio')).toBe(true);
    expect(puedeVer([], 'inicio')).toBe(true);
    expect(puedeVer(null, 'inicio')).toBe(true);
    expect(puedeVer([], 'intereses')).toBe(true);
  });
});
