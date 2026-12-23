import { DestroyRef, signal } from '@angular/core';
import { of } from 'rxjs';
import { ConfigSeccion } from '../secciones';
import { FormularioDinamico } from './formulario-dinamico';

describe('FormularioDinamico', () => {
  const config: ConfigSeccion = {
    clave: 'x',
    titulo: 'X',
    ayuda: [],
    privadoSi: { campo: 'titularId', noVacio: true, distintoDe: [1] },
    campos: [
      { nombre: 'titularId', etiqueta: 'Titular', tipo: 'select' },
      {
        nombre: 'saldo',
        etiqueta: 'Saldo a la fecha de conclusión: *',
        etiquetaPorTipo: { 1: 'Saldo a la fecha de ingreso: *', 3: 'Saldo al 31 de diciembre: *' },
        tipo: 'moneda',
      },
      { nombre: 'tipoMonedaId', etiqueta: 'Moneda', tipo: 'select', valorInicial: 101 },
      {
        nombre: 'nota',
        etiqueta: 'Nota',
        tipo: 'texto',
        privadoSi: { campo: 'saldo', noVacio: true },
      },
      { nombre: 'fija', etiqueta: 'Fija', tipo: 'texto', privado: true },
    ],
  };

  const crear = (cfg: ConfigSeccion = config) => {
    const tipo = signal<number | null>(1);
    const form = new FormularioDinamico(
      {
        config: () => cfg,
        tipoMovimientoId: () => tipo(),
        soloLectura: () => false,
        opcionesDe: () => of([]),
        alFallarOpciones: () => undefined,
      },
      { onDestroy: () => () => undefined } as unknown as DestroyRef,
    );
    form.preparar();
    return { form, tipo };
  };

  const campo = (f: FormularioDinamico, nombre: string) =>
    f
      .bloques()
      .flatMap((b) => b.campos)
      .find((c) => c.nombre === nombre)!;

  it('etiquetaPorTipo usa el texto del tipo y, si no hay, la etiqueta general', () => {
    const { form } = crear();
    expect(campo(form, 'saldo').etiqueta).toBe('Saldo a la fecha de ingreso: *');
    const otro = crear();
    otro.tipo.set(3);
    expect(campo(otro.form, 'saldo').etiqueta).toBe('Saldo al 31 de diciembre: *');
    otro.tipo.set(4);
    expect(campo(otro.form, 'saldo').etiqueta).toBe('Saldo a la fecha de conclusión: *');
    expect(campo(otro.form, 'titularId').etiqueta).toBe('Titular');
  });

  it('valorInicial se pone en altas y al preparar sin registro, no al editar', () => {
    const { form } = crear();
    expect(form.form().controls['tipoMonedaId'].value).toBe(101);
    form.preparar({ tipoMonedaId: null } as never);
    expect(form.form().controls['tipoMonedaId'].value).toBeNull();
    form.vaciar(true);
    expect(form.form().controls['tipoMonedaId'].value).toBe(101);
    form.vaciar();
    expect(form.form().controls['tipoMonedaId'].value).toBeNull();
    // Editar un registro sin moneda no la rellena con la inicial.
    form.vaciar();
    form.rellenar({ titularId: 1, tipoMonedaId: null } as never);
    form.sincronizar();
    expect(form.form().controls['tipoMonedaId'].value).toBeNull();
    // Y un registro con otra moneda la conserva.
    form.vaciar();
    form.rellenar({ tipoMonedaId: 5 } as never);
    expect(form.form().controls['tipoMonedaId'].value).toBe(5);
  });

  it('privadoSi resalta según el valor: solo con titular distinto del declarante', () => {
    const { form } = crear();
    const privado = (n: string) => campo(form, n).privado;
    expect(privado('saldo')).toBeFalsy();
    form.form().patchValue({ titularId: 1 });
    expect(privado('saldo')).toBeFalsy();
    form.form().patchValue({ titularId: 3 });
    expect(privado('saldo')).toBe(true);
    expect(privado('titularId')).toBe(true);
    form.form().patchValue({ titularId: 1 });
    expect(privado('saldo')).toBeFalsy();
  });

  it('el privadoSi del campo manda sobre el de la sección y privado:true siempre resalta', () => {
    const { form } = crear();
    expect(campo(form, 'nota').privado).toBeFalsy();
    form.form().patchValue({ saldo: '10' });
    expect(campo(form, 'nota').privado).toBe(true);
    expect(campo(form, 'fija').privado).toBe(true);
    // titular distinto: la sección resalta lo suyo, pero «nota» sigue su propia condición.
    form.form().patchValue({ saldo: '', titularId: 3 });
    expect(campo(form, 'nota').privado).toBeFalsy();
    expect(campo(form, 'saldo').privado).toBe(true);
  });
});
