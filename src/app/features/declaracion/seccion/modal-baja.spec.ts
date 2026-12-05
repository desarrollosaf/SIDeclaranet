import { TestBed } from '@angular/core/testing';
import { ModalBaja } from './modal-baja';

describe('ModalBaja', () => {
  const motivos = [
    { id: 1, nombre: 'VENTA' },
    { id: 4, nombre: 'OTRO(ESPECIFIQUE)' },
  ];

  const crear = () => {
    const fixture = TestBed.createComponent(ModalBaja);
    fixture.componentRef.setInput('motivos', motivos);
    fixture.detectChanges();
    const confirmar = vi.fn();
    fixture.componentInstance.confirmar.subscribe(confirmar);
    const form = (
      fixture.componentInstance as unknown as {
        formulario: { form: () => import('@angular/forms').FormGroup };
      }
    ).formulario.form();
    const enviar = () => {
      (fixture.nativeElement as HTMLElement)
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { cancelable: true }));
      fixture.detectChanges();
    };
    return { fixture, confirmar, form, enviar, el: fixture.nativeElement as HTMLElement };
  };

  it('exige el motivo antes de confirmar', () => {
    const { confirmar, enviar } = crear();
    enviar();
    expect(confirmar).not.toHaveBeenCalled();
  });

  it('con un motivo normal confirma sin «Especifique»', () => {
    const { confirmar, form, enviar, fixture, el } = crear();
    form.controls['motivoBajaId'].setValue(1);
    fixture.detectChanges();
    expect(el.querySelector('#baja-motivoBaja')).toBeNull();
    enviar();
    expect(confirmar).toHaveBeenCalledWith({ motivoBajaId: 1, motivoBaja: null });
  });

  it('con «otro» (4) pide especificar y lo envía', () => {
    const { confirmar, form, enviar, fixture, el } = crear();
    form.controls['motivoBajaId'].setValue(4);
    fixture.detectChanges();
    expect(el.querySelector('#baja-motivoBaja')).not.toBeNull();
    enviar();
    expect(confirmar).not.toHaveBeenCalled();
    form.controls['motivoBaja'].setValue('regalo');
    enviar();
    expect(confirmar).toHaveBeenCalledWith({ motivoBajaId: 4, motivoBaja: 'regalo' });
  });
});
