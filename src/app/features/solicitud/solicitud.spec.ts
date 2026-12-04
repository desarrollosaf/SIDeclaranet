import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { SolicitudService } from '../../core/services/solicitud.service';
import { Solicitud } from './solicitud';

describe('Solicitud', () => {
  const servicio = { solicitar: vi.fn() };

  const crear = () => {
    const fixture = TestBed.createComponent(Solicitud);
    fixture.detectChanges();
    const componente = fixture.componentInstance as unknown as {
      form: FormGroup;
      submit: () => void;
      authMessage: () => string;
    };
    return { fixture, componente, form: componente.form };
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SolicitudService, useValue: servicio }],
    });
  });

  afterEach(() => vi.useRealTimers());

  it('valida que el correo sea obligatorio y tenga formato', () => {
    const { form } = crear();
    expect(form.controls['email'].hasError('required')).toBe(true);
    form.controls['email'].setValue('no-es-correo');
    expect(form.controls['email'].hasError('pattern')).toBe(true);
    form.controls['email'].setValue('ana@correo.com');
    expect(form.valid).toBe(true);
  });

  it('no envía si el formulario es inválido', () => {
    const { componente } = crear();
    componente.submit();
    expect(servicio.solicitar).not.toHaveBeenCalled();
  });

  it('envía el correo y muestra el éxito con el enlace de desarrollo', () => {
    servicio.solicitar.mockReturnValue(
      of({ mensaje: 'Enlace enviado.', enlaceDesarrollo: 'http://localhost:4230/solicitud/tok' }),
    );
    const { fixture, componente, form } = crear();
    form.controls['email'].setValue('ana@correo.com');

    componente.submit();
    fixture.detectChanges();

    expect(servicio.solicitar).toHaveBeenCalledWith('ana@correo.com');
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.aviso-exito')?.textContent).toContain('Enlace enviado.');
    expect(el.querySelector('.dev a')?.getAttribute('href')).toBe('/solicitud/tok');
    expect(el.querySelector('form')).toBeNull();
  });

  it('no muestra el recuadro de desarrollo si no viene enlace', () => {
    servicio.solicitar.mockReturnValue(of({ mensaje: 'Enlace enviado.' }));
    const { fixture, componente, form } = crear();
    form.controls['email'].setValue('ana@correo.com');
    componente.submit();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.dev')).toBeNull();
  });

  it('muestra el mensaje del servidor cuando falla', () => {
    const mensaje = 'No se encontraron declaraciones enviadas. Consulta con tu administrador.';
    servicio.solicitar.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404, error: { message: mensaje } })),
    );
    const { fixture, componente, form } = crear();
    form.controls['email'].setValue('ana@correo.com');

    componente.submit();
    vi.advanceTimersByTime(50);
    fixture.detectChanges();

    expect(componente.authMessage()).toBe(mensaje);
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.auth-error')?.textContent,
    ).toContain(mensaje);
  });
});
