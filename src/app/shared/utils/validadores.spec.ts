import { FormControl, FormGroup } from '@angular/forms';
import { coincideCon, contieneEtiquetas, MENSAJE_SIN_ETIQUETAS, sinEtiquetas } from './validadores';

describe('sinEtiquetas', () => {
  it.each([
    '<script>alert(1)</script>',
    'a <b>x',
    '</div>',
    '<!-- x',
    '<?php',
    'JavaScript:alert(1)',
    'x javascript:y',
  ])('rechaza %s', (texto) => {
    expect(sinEtiquetas(new FormControl(texto))).toEqual({ sinEtiquetas: MENSAJE_SIN_ETIQUETAS });
  });

  it.each(['', 'JUAN PÉREZ', '5 < 6', 'a<1', 'correo@dominio.gob.mx', 'Oficio 12/2026'])(
    'acepta %s',
    (texto) => {
      expect(sinEtiquetas(new FormControl(texto))).toBeNull();
      expect(contieneEtiquetas(texto)).toBe(false);
    },
  );

  it('acepta valores nulos o que no son texto', () => {
    expect(sinEtiquetas(new FormControl(null))).toBeNull();
    expect(sinEtiquetas(new FormControl(5))).toBeNull();
  });
});

describe('coincideCon', () => {
  const crear = (a: string, b: string) => {
    const grupo = new FormGroup({
      password: new FormControl(a),
      confirmar: new FormControl(b, coincideCon('password')),
    });
    // Al construirse, el control aún no tiene padre: se evalúa de nuevo ya dentro del grupo.
    grupo.controls.confirmar.updateValueAndValidity();
    return grupo;
  };

  it('marca error si el valor difiere del otro control', () => {
    expect(crear('abc12345', 'otra').controls.confirmar.errors).toEqual({ coincide: true });
  });

  it('acepta valores iguales', () => {
    expect(crear('abc12345', 'abc12345').controls.confirmar.errors).toBeNull();
  });

  it('se vuelve a evaluar al cambiar el otro control', () => {
    const grupo = crear('abc12345', 'abc12345');
    grupo.controls.password.setValue('nueva');
    grupo.controls.confirmar.updateValueAndValidity();
    expect(grupo.controls.confirmar.hasError('coincide')).toBe(true);
  });
});
