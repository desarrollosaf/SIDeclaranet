import { aplanarMenu, menuParaRoles, rutaActiva } from './menu';

describe('menuParaRoles', () => {
  it('un rol con acceso ve Inicio e Intereses', () => {
    expect(menuParaRoles(['Administrador']).map((e) => e.etiqueta)).toEqual([
      'Inicio',
      'Declaración de intereses',
    ]);
  });

  it('un declarante sin rol también ve Inicio e Intereses', () => {
    expect(menuParaRoles([]).map((e) => e.etiqueta)).toEqual(['Inicio', 'Declaración de intereses']);
    expect(menuParaRoles(null).map((e) => e.etiqueta)).toEqual(['Inicio', 'Declaración de intereses']);
  });

  it('aplanarMenu devuelve los destinos sin grupo', () => {
    const planas = aplanarMenu(menuParaRoles(['Administrador']));
    expect(planas[0].ruta).toBe('/home');
    expect(planas[0].grupo).toBeNull();
  });
});

describe('rutaActiva', () => {
  const hojas = aplanarMenu(menuParaRoles(['Administrador']));

  it('elige la ruta del menú que coincide', () => {
    expect(rutaActiva('/home', hojas)).toBe('/home');
    expect(rutaActiva('/home?x=1', hojas)).toBe('/home');
  });

  it('no coincide por prefijo parcial', () => {
    expect(rutaActiva('/homex', hojas)).toBeNull();
  });
});
