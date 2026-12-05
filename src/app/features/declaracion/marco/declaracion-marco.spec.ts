import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { DeclaracionesService } from '../../../core/services/declaraciones.service';
import { ToastService } from '../../../core/services/toast.service';
import { DeclaracionEstado } from '../declaracion-estado';
import { DeclaracionMarco } from './declaracion-marco';

describe('DeclaracionMarco', () => {
  const pdf = vi.fn();
  const resumen = signal<object | null>(null);
  const estado = {
    iniciar: vi.fn(),
    resumen,
    secciones: signal([]),
    visibles: signal([]),
    avance: signal({ hechas: 0, total: 0 }),
    error: signal(false),
  };

  const crear = (datos: object) => {
    resumen.set(datos);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DeclaracionesService, useValue: { pdf } },
        { provide: ToastService, useValue: { errorHttp: vi.fn() } },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ id: '5' })),
            snapshot: { paramMap: convertToParamMap({ id: '5' }) },
          },
        },
      ],
    });
    TestBed.overrideComponent(DeclaracionMarco, {
      set: { providers: [{ provide: DeclaracionEstado, useValue: estado }] },
    });
    const fixture = TestBed.createComponent(DeclaracionMarco);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  const textos = (el: HTMLElement) =>
    Array.from(el.querySelectorAll('.marco__acciones .btn')).map((b) => b.textContent?.trim());

  beforeEach(() => vi.clearAllMocks());

  it('editable: Ver declaración y Enviar declaración; sin Aclaraciones', () => {
    const el = crear({ editable: true, aclaracion: 'no-disponible', tipoMovimiento: 'Inicial' });
    expect(textos(el)).toEqual([
      'Ver declaración',
      'Enviar declaración',
      'Volver a mis declaraciones',
    ]);
    expect(el.querySelector('a[href="/declaraciones/5/enviar"]')).not.toBeNull();
  });

  it('enviada con aclaración disponible: muestra Aclaraciones y no Enviar', () => {
    const el = crear({ editable: false, aclaracion: 'disponible', tipoMovimiento: 'Inicial' });
    expect(textos(el)).toEqual(['Ver declaración', 'Aclaraciones', 'Volver a mis declaraciones']);
    expect(el.querySelector('a[href="/declaraciones/5/aclaraciones"]')).not.toBeNull();
  });

  it('Ver declaración pide el PDF y lo abre', () => {
    const blob = new Blob(['x'], { type: 'application/pdf' });
    pdf.mockReturnValue(of(blob));
    const abrir = vi.spyOn(window, 'open').mockReturnValue(null);
    URL.createObjectURL = vi.fn(() => 'blob:x');
    const el = crear({ editable: true, aclaracion: 'no-disponible', tipoMovimiento: 'Inicial' });
    el.querySelector<HTMLButtonElement>('.marco__acciones button')!.click();
    expect(pdf).toHaveBeenCalledWith(5);
    expect(abrir).toHaveBeenCalledWith('blob:x', '_blank');
  });
});
