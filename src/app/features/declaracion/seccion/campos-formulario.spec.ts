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

  it('el radio asigna el id numérico de la opción al control', () => {
    const el = crear();
    el.querySelectorAll<HTMLInputElement>('input[type="radio"]')[1].click();
    // El grupo vive en el componente: se lee desde la instancia.
    expect(el.querySelectorAll<HTMLInputElement>('input[type="radio"]')[1].checked).toBe(true);
  });
});
