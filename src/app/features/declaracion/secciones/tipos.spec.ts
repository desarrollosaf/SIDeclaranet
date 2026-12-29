import { CONFIG_SECCIONES } from './index';
import {
  ConfigSeccion,
  SUBTITULO_PATRIMONIAL,
  cumpleCondicion,
  textoPorTipo,
  todosLosCampos,
} from './tipos';

describe('tipos de sección', () => {
  it('textoPorTipo prefiere el del tipo y cae al valor por omisión', () => {
    const porTipo = { 3: 'MODIFICACIÓN' };
    expect(textoPorTipo(porTipo, 'GENERAL', 3)).toBe('MODIFICACIÓN');
    expect(textoPorTipo(porTipo, 'GENERAL', 1)).toBe('GENERAL');
    expect(textoPorTipo(porTipo, 'GENERAL', null)).toBe('GENERAL');
    expect(textoPorTipo(undefined, undefined, 1)).toBeUndefined();
  });

  it('el subtítulo patrimonial cubre los cinco tipos', () => {
    for (const tipo of [1, 2, 3, 4, 5]) expect(SUBTITULO_PATRIMONIAL[tipo]).toBeTruthy();
  });

  it('todosLosCampos aplana los grupos y suma su visibleSi al de cada campo', () => {
    const config: ConfigSeccion = {
      clave: 'x',
      titulo: 'X',
      ayuda: [],
      campos: [{ nombre: 'tipo', etiqueta: 'Tipo', tipo: 'radio' }],
      grupos: [
        {
          titulo: 'Persona física',
          visibleSi: { campo: 'tipo', valores: [1] },
          campos: [
            {
              nombre: 'nombre',
              etiqueta: 'Nombre',
              tipo: 'texto',
              visibleSi: { campo: 'otro', valores: ['a'] },
            },
          ],
        },
      ],
    };
    const campos = todosLosCampos(config);
    expect(campos.map((c) => c.nombre)).toEqual(['tipo', 'nombre']);
    expect(campos[1].visibleSi).toEqual([
      { campo: 'tipo', valores: [1] },
      { campo: 'otro', valores: ['a'] },
    ]);
  });

  it('positivo: un monto vacío o en 0 no cuenta como ingreso', () => {
    const cond = { campo: 'monto', positivo: true };
    expect(cumpleCondicion(cond, { monto: '' })).toBe(false);
    expect(cumpleCondicion(cond, { monto: null })).toBe(false);
    expect(cumpleCondicion(cond, { monto: '0' })).toBe(false);
    expect(cumpleCondicion(cond, { monto: '0.00' })).toBe(false);
    expect(cumpleCondicion(cond, { monto: '0.01' })).toBe(true);
    expect(cumpleCondicion(cond, { monto: '1,250.00' })).toBe(true);
  });
});

describe('campos obligatorios', () => {
  it('todos llevan asterisco en su etiqueta', () => {
    const configs = Object.values(CONFIG_SECCIONES).flatMap((c) => [
      c,
      ...(c.subListas ?? []).map((s) => s.config),
    ]);
    const sinMarca = configs.flatMap((c) =>
      todosLosCampos(c)
        .filter((campo) => campo.requerido && !campo.etiqueta.includes('*'))
        .map((campo) => `${c.clave}: ${campo.nombre}`),
    );
    expect(sinMarca).toEqual([]);
  });
});
