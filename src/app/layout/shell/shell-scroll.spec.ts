import { debeIrArriba } from './shell';

describe('debeIrArriba', () => {
  it('sube al pasar de una sección a la siguiente', () => {
    expect(debeIrArriba('/declaraciones/5/domicilio', '/declaraciones/5/empleo')).toBe(true);
  });

  it('sube al pasar de «Antes de comenzar» a la primera sección y de regreso', () => {
    expect(debeIrArriba('/declaraciones/5', '/declaraciones/5/datos-generales')).toBe(true);
    expect(debeIrArriba('/declaraciones/5/datos-generales', '/declaraciones/5')).toBe(true);
  });

  it('sube al cambiar de pantalla', () => {
    expect(debeIrArriba('/home', '/intereses')).toBe(true);
  });

  it('no sube al abrir o cerrar un modal hijo', () => {
    expect(debeIrArriba('/solicitudes', '/solicitudes/3')).toBe(false);
    expect(debeIrArriba('/solicitudes/3', '/solicitudes')).toBe(false);
  });

  it('no sube si solo cambian los query params', () => {
    expect(debeIrArriba('/home?p=1', '/home?p=2')).toBe(false);
  });
});
