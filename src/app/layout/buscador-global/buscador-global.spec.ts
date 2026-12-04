import { aplanarMenu, menuParaRoles } from '../../core/access/menu';
import { filtrarModulos, resaltar } from './buscador-global';

describe('filtrarModulos y resaltar', () => {
  const destinos = aplanarMenu(menuParaRoles(['Administrador']));

  it('encuentra módulos sin acentos ni mayúsculas', () => {
    expect(filtrarModulos(destinos, 'INICIO').length).toBe(1);
    expect(filtrarModulos(destinos, 'zzz')).toEqual([]);
  });

  it('resalta la coincidencia respetando acentos originales', () => {
    expect(resaltar('Detección', 'ecci')).toEqual([
      { texto: 'Det', resaltado: false },
      { texto: 'ecci', resaltado: true },
      { texto: 'ón', resaltado: false },
    ]);
    expect(resaltar('abc', '')).toEqual([{ texto: 'abc', resaltado: false }]);
  });
});
