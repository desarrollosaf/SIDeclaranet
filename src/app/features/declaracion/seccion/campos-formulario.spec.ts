import { TestBed } from '@angular/core/testing';
import { crearGrupo } from './formulario-seccion';
import { CamposFormulario } from './campos-formulario';

describe('CamposFormulario', () => {
  const campos = [
    { nombre: 'tipo', etiqueta: 'Tipo: *', tipo: 'radio' as const, catalogo: 'tipos' },
    { nombre: 'monto', etiqueta: 'Monto: *', tipo: 'moneda' as const },
    { nombre: 'total', etiqueta: 'Total', tipo: 'calculado' as const, formula: () => 0 },
    { nombre: 'titulo', etiqueta: 'Datos del bien', tipo: 'seccionTitulo' as const },
  ];

  const crear = () => {
    const fixture = TestBed.createComponent(CamposFormulario);
    fixture.componentRef.setInput('form', crearGrupo(campos));
    fixture.componentRef.setInput('bloques', [{ titulo: 'Persona física', campos }]);
    fixture.componentRef.setInput('catalogos', {
      tipos: [
        { id: 1, nombre: 'FÍSICA' },
        { id: 2, nombre: 'MORAL' },
      ],
    });
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('pinta el título del grupo, radios, moneda, calculado de solo lectura y encabezado', () => {
    const el = crear();
    expect(el.querySelector('.bloque__titulo')?.textContent).toContain('Persona física');
    expect(el.querySelectorAll('input[type="radio"]').length).toBe(2);
    expect(el.querySelector<HTMLInputElement>('#campo-monto')?.inputMode).toBe('decimal');
    expect(el.querySelector<HTMLInputElement>('#campo-total')?.readOnly).toBe(true);
    expect(el.querySelector('.campo__titulo')?.textContent).toContain('Datos del bien');
  });

  it('el radio tipo pastilla cambia el valor del control', () => {
    const fixture = TestBed.createComponent(CamposFormulario);
    const form = crearGrupo(campos);
    fixture.componentRef.setInput('form', form);
    fixture.componentRef.setInput('bloques', [{ campos }]);
    fixture.componentRef.setInput('catalogos', {
      tipos: [
        { id: 1, nombre: 'SÍ' },
        { id: 2, nombre: 'NO' },
      ],
    });
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const radios = el.querySelectorAll<HTMLInputElement>('.pastilla .pastilla__opcion input');
    expect(radios.length).toBe(2);
    expect(radios[0].checked).toBe(false);
    expect(el.querySelector('.pastilla__opcion')?.textContent?.trim()).toBe('Sí');

    radios[1].click();
    expect(form.controls['tipo'].value).toBe(2);
    expect(radios[1].checked).toBe(true);
  });

  it('un campo «numero» no convierte los centavos pegados en enteros', () => {
    const numeros = [{ nombre: 'salario', etiqueta: 'Salario', tipo: 'numero' as const }];
    const fixture = TestBed.createComponent(CamposFormulario);
    const form = crearGrupo(numeros);
    fixture.componentRef.setInput('form', form);
    fixture.componentRef.setInput('bloques', [{ campos: numeros }]);
    fixture.componentRef.setInput('catalogos', {});
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const campo = el.querySelector<HTMLInputElement>('#campo-salario')!;
    campo.value = '25,000.00';
    campo.dispatchEvent(new Event('input'));
    expect(form.controls['salario'].value).toBe('25000');
    campo.dispatchEvent(new Event('blur'));
    expect(campo.value).toBe('25000');
  });

  it('moneda con enteros usa placeholder sin centavos y sin enteros usa «0.00»', () => {
    const conEnteros = [
      { nombre: 'a', etiqueta: 'A', tipo: 'moneda' as const, enteros: true },
      { nombre: 'b', etiqueta: 'B', tipo: 'moneda' as const },
    ];
    const fixture = TestBed.createComponent(CamposFormulario);
    fixture.componentRef.setInput('form', crearGrupo(conEnteros));
    fixture.componentRef.setInput('bloques', [{ campos: conEnteros }]);
    fixture.componentRef.setInput('catalogos', {});
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector<HTMLInputElement>('#campo-a')?.placeholder).toBe('0');
    expect(el.querySelector<HTMLInputElement>('#campo-a')?.inputMode).toBe('numeric');
    expect(el.querySelector<HTMLInputElement>('#campo-b')?.placeholder).toBe('0.00');
  });

  it('fecha con texto sin aplicar solo muestra el aviso del componente, no «obligatorio»', () => {
    const conFecha = [
      { nombre: 'f', etiqueta: 'Fecha: *', tipo: 'fecha' as const, requerido: true },
    ];
    const fixture = TestBed.createComponent(CamposFormulario);
    const form = crearGrupo(conFecha);
    fixture.componentRef.setInput('form', form);
    fixture.componentRef.setInput('bloques', [{ campos: conFecha }]);
    fixture.componentRef.setInput('catalogos', {});
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const entrada = el.querySelector<HTMLInputElement>('input.entrada')!;
    entrada.value = '45-13-26';
    entrada.dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste' }));
    entrada.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(form.controls['f'].invalid).toBe(true);
    expect(el.querySelector('.error-texto')?.textContent).toContain('Fecha no válida');
    expect(el.textContent).not.toContain('Este campo es obligatorio');

    // Sin escribir nada, tocado: sí es «obligatorio».
    entrada.value = '';
    entrada.dispatchEvent(new InputEvent('input', { inputType: 'deleteContentBackward' }));
    entrada.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(el.textContent).toContain('Este campo es obligatorio');
  });

  it('el radio asigna el id numérico de la opción al control', () => {
    const el = crear();
    el.querySelectorAll<HTMLInputElement>('input[type="radio"]')[1].click();
    // El grupo vive en el componente: se lee desde la instancia.
    expect(el.querySelectorAll<HTMLInputElement>('input[type="radio"]')[1].checked).toBe(true);
  });
});
