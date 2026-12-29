import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ContrasenaService } from '../../core/services/contrasena.service';
import { ToastService } from '../../core/services/toast.service';
import { CambiarContrasena } from './cambiar';
import { Olvide } from './olvide';
import { Restablecer } from './restablecer';

const servicio = {
  olvide: vi.fn(),
  verificar: vi.fn(),
  restablecer: vi.fn(),
  cambiar: vi.fn(),
};
const toast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };

const escribir = (el: HTMLElement, selector: string, valor: string) => {
  const input = el.querySelector<HTMLInputElement>(selector)!;
  input.value = valor;
  input.dispatchEvent(new Event('input'));
};

beforeEach(() => {
  vi.clearAllMocks();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ContrasenaService, useValue: servicio },
      { provide: ToastService, useValue: toast },
    ],
  });
});

describe('Olvide', () => {
  it('no envía con correo inválido', () => {
    const fixture = TestBed.createComponent(Olvide);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    escribir(el, 'input[type=email]', 'no-es-correo');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(servicio.olvide).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Ingresa un correo válido');
  });

  it('envía el correo y muestra el mensaje y el enlace de desarrollo', () => {
    servicio.olvide.mockReturnValue(
      of({
        mensaje: 'Si el correo está registrado…',
        enlaceDesarrollo: 'http://x/restablecer-contrasena/abc',
      }),
    );
    const fixture = TestBed.createComponent(Olvide);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    escribir(el, 'input[type=email]', ' ana@correo.com ');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(servicio.olvide).toHaveBeenCalledWith('ana@correo.com');
    expect(el.textContent).toContain('Si el correo está registrado');
    expect(el.querySelector('.dev a')?.getAttribute('href')).toBe('/restablecer-contrasena/abc');
  });

  it('con 503 avisa sin marcar el correo ni sacudir', () => {
    const mensaje = 'Por ahora no es posible cambiar la contraseña desde aquí.';
    servicio.olvide.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 503, error: { message: mensaje } })),
    );
    const fixture = TestBed.createComponent(Olvide);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    escribir(el, 'input[type=email]', 'ana@correo.com');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(el.querySelector('.aviso-info[role="alert"]')?.textContent).toContain(mensaje);
    expect(el.querySelector('.auth-error')).toBeNull();
    expect(el.querySelector('.field__control--error')).toBeNull();
    expect(el.querySelector('.acceso--shake')).toBeNull();
    expect(toast.error).not.toHaveBeenCalled();
  });
});

describe('Restablecer', () => {
  const crear = async () => {
    const fixture = TestBed.createComponent(Restablecer);
    fixture.componentRef.setInput('token', 'tok');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  };

  it('con enlace caducado muestra el error y el enlace para pedir otro', async () => {
    servicio.verificar.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 410, error: { message: 'El enlace ya caducó.' } }),
      ),
    );
    const el = (await crear()).nativeElement as HTMLElement;
    expect(el.querySelector('.auth-error')?.textContent).toContain('El enlace ya caducó.');
    expect(el.querySelector('a.submit--enlace')?.getAttribute('href')).toBe(
      '/recuperar-contrasena',
    );
  });

  it('valida que las contraseñas coincidan antes de enviar', async () => {
    servicio.verificar.mockReturnValue(of({ email: 'a***@correo.com' }));
    const fixture = await crear();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('a***@correo.com');
    const inputs = el.querySelectorAll<HTMLInputElement>('input');
    inputs[0].value = 'nueva1234';
    inputs[0].dispatchEvent(new Event('input'));
    inputs[1].value = 'otra12345';
    inputs[1].dispatchEvent(new Event('input'));
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(servicio.restablecer).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Las contraseñas no coinciden.');
  });

  it('al restablecer regresa al login con el aviso', async () => {
    servicio.verificar.mockReturnValue(of({ email: 'a***@correo.com' }));
    servicio.restablecer.mockReturnValue(of({ mensaje: 'Tu contraseña se cambió.' }));
    const fixture = await crear();
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const el = fixture.nativeElement as HTMLElement;
    const inputs = el.querySelectorAll<HTMLInputElement>('input');
    for (const i of [0, 1]) {
      inputs[i].value = 'nueva1234';
      inputs[i].dispatchEvent(new Event('input'));
    }
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    expect(servicio.restablecer).toHaveBeenCalledWith('tok', 'nueva1234', 'nueva1234');
    expect(navegar).toHaveBeenCalledWith('/login', {
      state: { registro: { mensaje: 'Tu contraseña se cambió.' } },
    });
  });
});

describe('CambiarContrasena', () => {
  const llenar = (el: HTMLElement, actual: string, nueva: string, conf: string) => {
    const inputs = el.querySelectorAll<HTMLInputElement>('input.form-control');
    [actual, nueva, conf].forEach((v, i) => {
      inputs[i].value = v;
      inputs[i].dispatchEvent(new Event('input'));
    });
  };

  it('muestra el error del servidor si la actual no coincide', () => {
    servicio.cambiar.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { message: 'La contraseña ingresada no coincide con la actual.' },
          }),
      ),
    );
    const fixture = TestBed.createComponent(CambiarContrasena);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    llenar(el, 'mala', 'nueva1234', 'nueva1234');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(servicio.cambiar).toHaveBeenCalledWith('mala', 'nueva1234', 'nueva1234');
    expect(el.querySelector('.aviso--error')?.textContent).toContain('no coincide con la actual');
  });

  it('al cambiar avisa y regresa al inicio', () => {
    servicio.cambiar.mockReturnValue(of({ mensaje: 'Tu contraseña se actualizó.' }));
    const fixture = TestBed.createComponent(CambiarContrasena);
    fixture.detectChanges();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const el = fixture.nativeElement as HTMLElement;
    llenar(el, 'actual123', 'nueva1234', 'nueva1234');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    expect(toast.success).toHaveBeenCalledWith('Tu contraseña se actualizó.');
    expect(navegar).toHaveBeenCalledWith('/home');
  });

  it('no envía si falta la contraseña actual', () => {
    const fixture = TestBed.createComponent(CambiarContrasena);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    llenar(el, '', 'nueva1234', 'nueva1234');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(servicio.cambiar).not.toHaveBeenCalled();
    expect(el.textContent).toContain('La contraseña actual es obligatoria.');
  });
});
