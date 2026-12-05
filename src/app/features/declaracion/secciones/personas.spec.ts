import { SECCIONES_PERSONAS } from './bloque-personas';
import { EMPLEOS_PAREJA } from './pareja';
import { condiciones, ConfigSeccion, todosLosCampos } from './tipos';

// Revisa que las configuraciones del bloque personas sean coherentes: nombres únicos,
// condiciones que apuntan a campos existentes y columnas de lista definidas.
const CONFIGS: ConfigSeccion[] = [...SECCIONES_PERSONAS, EMPLEOS_PAREJA];

describe('secciones de personas', () => {
  it('registra pareja, dependientes, adeudos y préstamo o comodato', () => {
    expect(SECCIONES_PERSONAS.map((c) => c.clave)).toEqual([
      'pareja',
      'dependientes',
      'adeudos',
      'prestamo-comodato',
    ]);
  });

  for (const config of CONFIGS) {
    describe(config.clave, () => {
      const campos = todosLosCampos(config).filter((c) => c.tipo !== 'seccionTitulo');
      const nombres = campos.map((c) => c.nombre);

      it('no repite nombres de campo', () => {
        expect(new Set(nombres).size).toBe(nombres.length);
      });

      it('las condiciones apuntan a campos que existen', () => {
        for (const campo of campos) {
          for (const cond of condiciones(campo.visibleSi)) {
            expect(nombres).toContain(cond.campo);
          }
        }
      });

      it('los selects tienen catálogo u opciones y los obligatorios llevan asterisco', () => {
        for (const campo of campos) {
          if (campo.tipo === 'select' || campo.tipo === 'radio') {
            expect(campo.catalogo || campo.opciones).toBeTruthy();
          }
          if (campo.requerido) expect(campo.etiqueta).toContain('*');
        }
      });

      it('las columnas de la lista existen', () => {
        for (const col of config.columnas ?? []) {
          const esCampo = nombres.includes(col.campo);
          // Algunas columnas son calculadas por el servidor (nombre completo, descripción...).
          const calculadas = ['nombreCompleto', 'descripcion', 'nombre', 'cargo'];
          expect(esCampo || calculadas.includes(col.campo)).toBe(true);
        }
      });
    });
  }

  it('la pareja trae sus empleos como lista anidada', () => {
    const pareja = SECCIONES_PERSONAS[0];
    expect(pareja.subListas?.[0].clave).toBe('empleos');
    expect(pareja.subListas?.[0].config).toBe(EMPLEOS_PAREJA);
  });
});
