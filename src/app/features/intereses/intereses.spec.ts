import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { DeclaracionesService } from '../../core/services/declaraciones.service';
import { DeclaracionIntereses, InteresesService } from '../../core/services/intereses.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmacionService } from '../../shared/confirmacion/confirmacion.service';
import { Intereses, estatusIntereses, textoFolio } from './intereses';

const fila = (extra: Partial<DeclaracionIntereses> = {}): DeclaracionIntereses => ({
  id: 10,
  folio: 584,
  estatusId: 1,
  estatus: 'Iniciada',
  fechaDeclaracion: '2026-12-01',
  fechaEnvio: null,
  editable: true,
  ...extra,
});

describe('textoFolio y estatusIntereses', () => {
  it('el folio va a 10 dígitos y sin folio es un guion', () => {
    expect(textoFolio(fila())).toBe('0000000584');
    expect(textoFolio(fila({ folio: null }))).toBe('—');
  });

  it('verde si se envió, ámbar si está pendiente', () => {
    expect(estatusIntereses(fila()).tono).toBe('aviso');
    expect(estatusIntereses(fila({ fechaEnvio: '2026-12-02', estatus: 'Enviada' }))).toEqual({
      texto: 'ENVIADA',
      tono: 'ok',
    });
  });
});

describe('Intereses', () => {
  const servicio = { listar: vi.fn(), iniciar: vi.fn() };
  const confirmacion = { confirmar: vi.fn() };
  const toast = { success: vi.fn(), errorHttp: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: InteresesService, useValue: servicio },
        { provide: DeclaracionesService, useValue: { pdf: vi.fn() } },
        { provide: ConfirmacionService, useValue: confirmacion },
        { provide: ToastService, useValue: toast },
      ],
    });
    servicio.listar.mockReturnValue(of([fila()]));
  });

  it('carga la lista al abrir', () => {
    TestBed.createComponent(Intereses).detectChanges();
    expect(servicio.listar).toHaveBeenCalled();
  });

  it('nueva: confirma, inicia y abre la captura de la nueva declaración', async () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    servicio.iniciar.mockReturnValue(of({ id: 777, folio: 585 }));
    confirmacion.confirmar.mockImplementation(
      async (o: { alConfirmar: () => Promise<unknown> }) => {
        await o.alConfirmar();
        return true;
      },
    );
    const fixture = TestBed.createComponent(Intereses);
    fixture.detectChanges();
    await (fixture.componentInstance as unknown as { nueva: () => Promise<void> }).nueva();
    expect(navegar).toHaveBeenCalledWith(['/declaraciones', 777]);
  });

  it('nueva: si el servidor la rechaza muestra el error', async () => {
    const error = new Error('409');
    confirmacion.confirmar.mockRejectedValue(error);
    const fixture = TestBed.createComponent(Intereses);
    fixture.detectChanges();
    await (fixture.componentInstance as unknown as { nueva: () => Promise<void> }).nueva();
    expect(toast.errorHttp).toHaveBeenCalledWith(error, expect.any(String));
  });
});
