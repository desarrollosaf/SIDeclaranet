import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { RegistroService } from '../../core/services/registro.service';
import { ToastService } from '../../core/services/toast.service';
import { AccesoLayout } from '../../shared/acceso-layout/acceso-layout';
import { Registro } from './registro';

describe('Registro', () => {
  const servicio = {
    dependencias: vi.fn(),
    direcciones: vi.fn(),
    departamentos: vi.fn(),
    registrar: vi.fn(),
  };
  const toast = { errorHttp: vi.fn() };

  const crear = () => {
    const fixture = TestBed.createComponent(Registro);
    fixture.detectChanges();
    // Se accede a los miembros protegidos del componente solo para probarlo.
    const componente = fixture.componentInstance as unknown as {
      form: FormGroup;
      submit: () => void;
      direcciones: () => unknown[];
      departamentos: () => unknown[];
      authMessage: () => string;
    };
    return { fixture, componente, form: componente.form };
  };

  const datosValidos = {
    rfc: 'ABCD800101',
    homoclave: 'XY1',
    curp: 'ABCD800101HMCRRS09',
    nombre: ' Ana ',
    primerApellido: 'López',
    segundoApellido: '',
    cveIssemym: '1234567',
    email: 'Ana@Correo.com',
    confirmarEmail: 'Ana@Correo.com',
    password: 'secreto123',
    confirmarPassword: 'secreto123',
    aceptaAviso: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    servicio.dependencias.mockReturnValue(of([{ id: 1, nombre: 'Contraloría' }]));
    servicio.direcciones.mockReturnValue(of([{ id: 10, nombre: 'Dirección A' }]));
    servicio.departamentos.mockReturnValue(of([{ id: 100, nombre: 'Depto 1' }]));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: RegistroService, useValue: servicio },
        { provide: ToastService, useValue: toast },
      ],
    });
  });

  afterEach(() => vi.useRealTimers());

  it('ofrece la ayuda con los nombres del registro y los enlaces en otra pestaña', () => {
    const { fixture } = crear();
    const el = fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLButtonElement>('.ayuda__boton')!.click();
    fixture.detectChanges();

    const texto = el.querySelector('.ayuda__cuerpo')!.textContent!.replace(/\s+/g, ' ');
    expect(texto).toContain('Continuar con adscripción y cuenta');
    expect(texto).toContain('Registrarme');
    expect(texto).not.toContain('Validar');
    // El panel va fuera de .acceso para no heredar los colores del fondo vino.
    expect(el.querySelector('.acceso app-ayuda')).toBeNull();
    const enlaces = [...el.querySelectorAll<HTMLAnchorElement>('.ayuda__cuerpo a')];
    expect(enlaces.map((a) => a.getAttribute('href'))).toEqual([
      'https://citas.sat.gob.mx/',
      'https://www.gob.mx/curp/',
    ]);
    for (const a of enlaces) {
      expect(a.target).toBe('_blank');
      expect(a.rel).toBe('noopener noreferrer');
    }
  });

  it('carga las adscripciones al abrir y deja dirección y departamento sin opciones', () => {
    const { componente } = crear();
    expect(servicio.dependencias).toHaveBeenCalledTimes(1);
    expect(servicio.direcciones).not.toHaveBeenCalled();
    expect(componente.direcciones()).toEqual([]);
    expect(componente.departamentos()).toEqual([]);
  });

  it('en cascada carga los hijos y los limpia al cambiar el padre', () => {
    const { componente, form } = crear();
    form.controls['tipoDependencia'].setValue(1);
    expect(servicio.direcciones).toHaveBeenCalledWith(1);
    form.controls['tipoDireccion'].setValue(10);
    expect(servicio.departamentos).toHaveBeenCalledWith(10);
    expect(componente.departamentos()).toHaveLength(1);

    form.controls['tipoDependencia'].setValue(2);
    expect(form.controls['tipoDireccion'].value).toBeNull();
    expect(form.controls['tipoDepartamento'].value).toBeNull();
    expect(componente.departamentos()).toEqual([]);
  });

  it('exige que las confirmaciones coincidan', () => {
    const { form } = crear();
    form.patchValue({ email: 'a@b.com', confirmarEmail: 'otro@b.com' });
    expect(form.controls['confirmarEmail'].hasError('coincide')).toBe(true);
    form.controls['email'].setValue('otro@b.com');
    expect(form.controls['confirmarEmail'].hasError('coincide')).toBe(false);

    form.patchValue({ password: 'secreto123', confirmarPassword: 'secreto124' });
    expect(form.controls['confirmarPassword'].hasError('coincide')).toBe(true);
  });

  it('valida formato de RFC, homoclave, CURP y contraseña corta', () => {
    const { form } = crear();
    form.patchValue({ rfc: 'ABC1', homoclave: 'A', curp: 'XXXX', password: 'corta' });
    expect(form.controls['rfc'].invalid).toBe(true);
    expect(form.controls['homoclave'].invalid).toBe(true);
    expect(form.controls['curp'].invalid).toBe(true);
    expect(form.controls['password'].hasError('minlength')).toBe(true);
  });

  it('no envía si el formulario es inválido', () => {
    const { componente } = crear();
    componente.submit();
    expect(servicio.registrar).not.toHaveBeenCalled();
  });

  it('envía los datos recortados y va al login con el correo y el mensaje', () => {
    servicio.registrar.mockReturnValue(of({ mensaje: 'Cuenta creada.' }));
    const { componente, form } = crear();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    form.patchValue({ ...datosValidos, tipoDependencia: 1 });
    form.patchValue({ tipoDireccion: 10 });
    form.patchValue({ tipoDepartamento: 100 });

    componente.submit();

    expect(servicio.registrar).toHaveBeenCalledWith(
      expect.objectContaining({
        nombre: 'Ana',
        segundoApellido: undefined,
        tipoDependencia: 1,
        tipoDireccion: 10,
        tipoDepartamento: 100,
        aceptaAviso: true,
      }),
    );
    expect(navegar).toHaveBeenCalledWith('/login', {
      state: { registro: { email: 'ana@correo.com', mensaje: 'Cuenta creada.' } },
    });
  });

  it('muestra el mensaje del servidor cuando el registro falla', () => {
    const mensaje = 'Este correo ya está registrado con otra cuenta.';
    servicio.registrar.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 409, error: { message: mensaje } })),
    );
    const { componente, form } = crear();
    form.patchValue({ ...datosValidos, tipoDependencia: 1 });
    form.patchValue({ tipoDireccion: 10 });
    form.patchValue({ tipoDepartamento: 100 });

    componente.submit();
    vi.advanceTimersByTime(50);

    expect(componente.authMessage()).toBe(mensaje);
  });

  it('pinta los dos apartados y marca la casilla al aceptar el aviso', () => {
    const { fixture, form } = crear();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.panel__rejilla')).toHaveLength(2);
    expect(el.querySelector('#registro-tipoDepartamento')).not.toBeNull();
    expect(el.querySelector('input[maxlength="18"]')).not.toBeNull();
    expect(el.querySelector('app-modal')).toBeNull();
    expect(el.querySelector('.aviso__enlace')?.getAttribute('href')).toBe('/?ver=aviso');

    const layout = fixture.debugElement.query(By.directive(AccesoLayout));
    expect(layout.componentInstance.pideAviso()).toBe(true);
    layout.triggerEventHandler('aceptaAviso');
    fixture.detectChanges();

    expect(form.controls['aceptaAviso'].value).toBe(true);
    expect(el.querySelector<HTMLInputElement>('#registro-aviso')!.checked).toBe(true);
  });
});
