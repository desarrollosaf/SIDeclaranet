import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AclaracionesService } from '../../../core/services/aclaraciones.service';
import { FiscalService } from '../../../core/services/fiscal.service';
import { ToastService } from '../../../core/services/toast.service';
import { DeclaracionEstado } from '../declaracion-estado';
import { Fiscal } from './fiscal';

describe('Fiscal', () => {
  const servicio = { obtener: vi.fn(), guardar: vi.fn(), archivo: vi.fn() };
  const toast = { success: vi.fn(), errorHttp: vi.fn() };
  const estado = {
    declaracionId: signal<number | null>(8),
    resumen: signal<{ editable: boolean; aclaracion?: string } | null>({ editable: true }),
    siguiente: vi.fn(),
    recargarSecciones: vi.fn(),
  };

  const crear = () => {
    const fixture = TestBed.createComponent(Fiscal);
    fixture.detectChanges();
    const c = fixture.componentInstance as unknown as {
      obligado: { set: (v: boolean | null) => void };
      archivo: { set: (f: File | null) => void };
      guardar: () => void;
      faltaArchivo: () => boolean;
    };
    return { fixture, c, el: fixture.nativeElement as HTMLElement };
  };

  beforeEach(() => {
    vi.clearAllMocks();
    estado.resumen.set({ editable: true });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: FiscalService, useValue: servicio },
        { provide: ToastService, useValue: toast },
        { provide: DeclaracionEstado, useValue: estado },
        { provide: AclaracionesService, useValue: { listar: vi.fn(() => of({ secciones: [] })) } },
      ],
    });
    servicio.obtener.mockReturnValue(of({ requiereCargarEvidencia: null, tieneArchivo: false }));
  });

  it('carga la respuesta guardada de la declaración', () => {
    crear();
    expect(servicio.obtener).toHaveBeenCalledWith(8);
  });

  it('obligado sin acuse no deja guardar; con PDF guarda y pasa a la siguiente sección', () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    estado.siguiente.mockReturnValue({ clave: 'bienes-inmuebles' });
    servicio.guardar.mockReturnValue(of({ requiereCargarEvidencia: true, tieneArchivo: true }));
    const { c } = crear();
    c.obligado.set(true);
    expect(c.faltaArchivo()).toBe(true);
    c.guardar();
    expect(servicio.guardar).not.toHaveBeenCalled();

    const pdf = new File(['%PDF-1.7'], 'acuse.pdf', { type: 'application/pdf' });
    c.archivo.set(pdf);
    c.guardar();
    expect(servicio.guardar).toHaveBeenCalledWith(8, true, pdf);
    expect(estado.recargarSecciones).toHaveBeenCalled();
    expect(navegar).toHaveBeenCalledWith(['/declaraciones', 8, 'bienes-inmuebles']);
  });

  it('no obligado guarda sin archivo', () => {
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    servicio.guardar.mockReturnValue(of({ requiereCargarEvidencia: false, tieneArchivo: false }));
    const { c } = crear();
    c.obligado.set(false);
    c.guardar();
    expect(servicio.guardar).toHaveBeenCalledWith(8, false, null);
  });

  it('enviada: solo lectura, sin botón de guardar', () => {
    estado.resumen.set({ editable: false });
    servicio.obtener.mockReturnValue(of({ requiereCargarEvidencia: true, tieneArchivo: true }));
    const { el } = crear();
    expect(el.querySelector('button[type="submit"]')).toBeNull();
    expect(el.textContent).toContain('Ver acuse guardado');
  });

  it('en periodo de aclaración muestra el cuadro de aclaración', () => {
    estado.resumen.set({ editable: false, aclaracion: 'disponible' });
    const { el } = crear();
    expect(el.querySelector('app-aclaracion-seccion')).not.toBeNull();
  });
});
