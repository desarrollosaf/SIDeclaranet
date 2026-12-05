import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { EnvioService, EstadoEnvio } from '../../../core/services/envio.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmacionService } from '../../../shared/confirmacion/confirmacion.service';
import { EnviarDeclaracion } from './enviar';

describe('EnviarDeclaracion', () => {
  const servicio = { estado: vi.fn(), enviar: vi.fn() };
  const toast = { success: vi.fn(), errorHttp: vi.fn() };
  const confirmacion = { confirmar: vi.fn() };

  const completo: EstadoEnvio = {
    enviada: false,
    fechaEnvio: null,
    horaEnvio: null,
    faltantes: [],
    disponibleDesde: null,
  };
  const conFaltantes: EstadoEnvio = {
    ...completo,
    faltantes: [{ clave: 'domicilio', nombre: 'Domicilio del declarante' }],
    disponibleDesde: null,
  };

  const crear = async (estado: EstadoEnvio) => {
    servicio.estado.mockReturnValue(of(estado));
    const fixture = TestBed.createComponent(EnviarDeclaracion);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  };
  const boton = (el: HTMLElement) =>
    el.querySelector('button.btn--primary') as HTMLButtonElement | null;

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: EnvioService, useValue: servicio },
        { provide: ToastService, useValue: toast },
        { provide: ConfirmacionService, useValue: confirmacion },
        {
          provide: ActivatedRoute,
          useValue: { parent: { paramMap: of(convertToParamMap({ id: '7' })) } },
        },
      ],
    });
  });

  it('consulta el estado con el id de la ruta padre', async () => {
    await crear(completo);
    expect(servicio.estado).toHaveBeenCalledWith(7);
  });

  it('con faltantes los lista con su liga y deshabilita el envío', async () => {
    const fixture = await crear(conFaltantes);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('FALTAN SECCIONES POR REGISTRAR');
    expect(el.querySelector('li a')?.getAttribute('href')).toBe('/declaraciones/7/domicilio');
    expect(boton(el)?.disabled).toBe(true);
  });

  it('si ya fue enviada muestra fecha y hora y la liga a inicio', async () => {
    const fixture = await crear({
      enviada: true,
      fechaEnvio: '2026-05-02',
      horaEnvio: '10:20:30',
      faltantes: [],
      disponibleDesde: null,
    });
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('2026-05-02');
    expect(el.textContent).toContain('10:20:30');
    expect(el.querySelector('a.btn')?.getAttribute('href')).toBe('/home');
    expect(boton(el)).toBeNull();
  });

  it('al confirmar envía, avisa y va a /home', async () => {
    const fixture = await crear(completo);
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    servicio.enviar.mockReturnValue(of({ mensaje: 'Enviada', fechaEnvio: 'x', horaEnvio: 'y' }));
    confirmacion.confirmar.mockImplementation(
      async (o: { alConfirmar: () => Promise<unknown> }) => {
        await o.alConfirmar();
        return true;
      },
    );
    boton(fixture.nativeElement)?.click();
    await fixture.whenStable();
    expect(confirmacion.confirmar).toHaveBeenCalledWith(
      expect.objectContaining({ titulo: '¿ESTÁ SEGURO?', tipo: 'advertencia' }),
    );
    expect(servicio.enviar).toHaveBeenCalledWith(7);
    expect(toast.success).toHaveBeenCalledWith('Enviada');
    expect(navegar).toHaveBeenCalledWith('/home');
  });

  it('si cancela no envía', async () => {
    const fixture = await crear(completo);
    confirmacion.confirmar.mockResolvedValue(false);
    boton(fixture.nativeElement)?.click();
    await fixture.whenStable();
    expect(servicio.enviar).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('422 actualiza la lista de faltantes', async () => {
    const fixture = await crear(completo);
    const faltantes = [{ clave: 'ingresos', nombre: 'Ingresos netos' }];
    confirmacion.confirmar.mockRejectedValue(
      new HttpErrorResponse({ status: 422, error: { message: 'Faltan', faltantes } }),
    );
    boton(fixture.nativeElement)?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Ingresos netos');
    expect(servicio.estado).toHaveBeenCalledTimes(1);
  });

  it('409 recarga el estado y otro error muestra el mensaje genérico', async () => {
    const fixture = await crear(completo);
    confirmacion.confirmar.mockRejectedValueOnce(new HttpErrorResponse({ status: 409 }));
    boton(fixture.nativeElement)?.click();
    await fixture.whenStable();
    expect(servicio.estado).toHaveBeenCalledTimes(2);

    confirmacion.confirmar.mockRejectedValueOnce(new HttpErrorResponse({ status: 500 }));
    fixture.detectChanges();
    boton(fixture.nativeElement)?.click();
    await fixture.whenStable();
    expect(toast.errorHttp).toHaveBeenLastCalledWith(
      expect.anything(),
      '¡Ocurrió un error al enviar la declaración!',
    );
  });

  it('muestra el error si el estado no carga', async () => {
    servicio.estado.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({ status: 404, error: { message: 'Declaración no encontrada' } }),
      ),
    );
    const fixture = TestBed.createComponent(EnviarDeclaracion);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent,
    ).toContain('Declaración no encontrada');
  });
});
