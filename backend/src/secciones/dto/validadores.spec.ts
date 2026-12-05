import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { TextoMayusculas } from './transformaciones';
import {
  esFechaIsoValida,
  FechaIso,
  IdCatalogo,
  Moneda,
  Opcional,
  RequeridoSi,
} from './validadores';

class Prueba {
  @IdCatalogo('Tipo inválido')
  tipoId!: number;

  @RequeridoSi((o: Prueba) => o.tipoId === 4, 'Especifique')
  @TextoMayusculas()
  otro?: string | null;

  @Opcional()
  @Moneda()
  monto?: number | null;

  @Opcional()
  @FechaIso('Fecha inválida')
  fecha?: string | null;
}

const errores = async (plano: object) =>
  (await validate(plainToInstance(Prueba, plano))).map((e) => e.property);

describe('validadores de sección', () => {
  it('RequeridoSi exige el campo solo cuando se cumple la condición', async () => {
    expect(await errores({ tipoId: 4 })).toContain('otro');
    expect(await errores({ tipoId: 4, otro: '  ' })).toContain('otro');
    expect(await errores({ tipoId: 4, otro: 'x' })).toEqual([]);
    expect(await errores({ tipoId: 1 })).toEqual([]);
  });

  it('Moneda acepta ≥ 0 con 2 decimales y texto con comas; vacío es null', async () => {
    expect(await errores({ tipoId: 1, monto: '1,234.50' })).toEqual([]);
    expect(await errores({ tipoId: 1, monto: '' })).toEqual([]);
    expect(await errores({ tipoId: 1, monto: -1 })).toContain('monto');
    expect(await errores({ tipoId: 1, monto: 1.234 })).toContain('monto');
    expect(await errores({ tipoId: 1, monto: 'abc' })).toContain('monto');
  });

  it('FechaIso rechaza fechas inexistentes', async () => {
    expect(await errores({ tipoId: 1, fecha: '2026-02-28' })).toEqual([]);
    expect(await errores({ tipoId: 1, fecha: '2026-02-30' })).toContain(
      'fecha',
    );
    expect(await errores({ tipoId: 1, fecha: '28/02/2026' })).toContain(
      'fecha',
    );
    expect(esFechaIsoValida(null)).toBe(false);
  });
});
