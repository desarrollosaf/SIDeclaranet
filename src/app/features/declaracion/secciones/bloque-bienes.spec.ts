import { SECCIONES_BIENES } from './bloque-bienes';
import { todosLosCampos } from './tipos';

describe('SECCIONES_BIENES', () => {
  it('registra las cuatro secciones de bienes', () => {
    expect(SECCIONES_BIENES.map((s) => s.clave)).toEqual([
      'bienes-inmuebles',
      'vehiculos',
      'bienes-muebles',
      'inversiones',
    ]);
  });

  for (const seccion of SECCIONES_BIENES) {
    describe(seccion.clave, () => {
      const campos = todosLosCampos(seccion);

      it('no repite nombres de campo (cada nombre es un control del formulario)', () => {
        const nombres = campos.map((c) => c.nombre);
        expect(new Set(nombres).size).toBe(nombres.length);
      });

      it('las columnas de la lista apuntan a campos existentes', () => {
        for (const columna of seccion.columnas ?? []) {
          expect(campos.some((c) => c.nombre === columna.campo)).toBe(true);
        }
      });

      it('las condiciones y los dependientes apuntan a campos existentes', () => {
        const nombres = new Set(campos.map((c) => c.nombre));
        for (const campo of campos) {
          const condiciones = Array.isArray(campo.visibleSi)
            ? campo.visibleSi
            : campo.visibleSi
              ? [campo.visibleSi]
              : [];
          for (const cond of condiciones) expect(nombres.has(cond.campo)).toBe(true);
          if (campo.dependiente) expect(nombres.has(campo.dependiente.campo)).toBe(true);
        }
      });

      it('tiene subtítulo e instrucciones por tipo de movimiento', () => {
        for (const tipo of [1, 2, 3, 4, 5]) {
          expect(seccion.subtituloPorTipo?.[tipo]).toBeTruthy();
          expect(seccion.instruccionesPorTipo?.[tipo]).toBeTruthy();
        }
      });
    });
  }
});
