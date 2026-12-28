import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { AclaracionesService } from '../../../core/services/aclaraciones.service';
import { FiscalService } from '../../../core/services/fiscal.service';
import { ConfirmacionService } from '../../../shared/confirmacion/confirmacion.service';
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
    anterior: vi.fn(),
    recargarSecciones: vi.fn(),
  };

  const crear = () => {
    const fixture = TestBed.createComponent(Fiscal);
    fixture.detectChanges();
    const c = fixture.componentInstance as unknown as {
      obligado: { (): boolean | null; set: (v: boolean | null) => void };
      archivo: { (): File | null; set: (f: File | null) => void };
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
    servicio.archivo.mockReturnValue(of(new Blob(['%PDF'], { type: 'application/pdf' })));
    estado.declaracionId.set(8);
    URL.createObjectURL = vi.fn(() => 'blob:acuse');
    URL.revokeObjectURL = vi.fn();
  });

  describe('«No» con archivo', () => {
    const esperar = () => new Promise((r) => setTimeout(r));
    const abrir = (guardado: boolean) => {
      servicio.obtener.mockReturnValue(
        of({ requiereCargarEvidencia: guardado ? true : null, tieneArchivo: guardado }),
      );
      servicio.guardar.mockReturnValue(of({ requiereCargarEvidencia: false, tieneArchivo: false }));
      vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      estado.siguiente.mockReturnValue(null);
      return crear();
    };
    const pregunta = (r: boolean) =>
      vi.spyOn(TestBed.inject(ConfirmacionService), 'confirmar').mockResolvedValue(r);

    it('con acuse guardado, cancelar no llama a la API y vuelve a «Sí»', async () => {
      const { c } = abrir(true);
      const confirmar = pregunta(false);
      c.obligado.set(false);
      c.guardar();
      await esperar();
      expect(confirmar).toHaveBeenCalledWith(
        expect.objectContaining({
          titulo: 'Cambiar a «No»',
          mensaje: 'Se borrará el acuse que ya subiste.',
          textoCancelar: 'Conservar',
        }),
      );
      expect(servicio.guardar).not.toHaveBeenCalled();
      expect(c.obligado()).toBe(true);
    });

    it('aceptar guarda «No» sin mandar archivo', async () => {
      const { c } = abrir(true);
      pregunta(true);
      c.obligado.set(false);
      c.guardar();
      await esperar();
      expect(servicio.guardar).toHaveBeenCalledWith(8, false, null);
    });

    it('con archivo solo elegido avisa que se descartará y cancelar lo conserva', async () => {
      const { c } = abrir(false);
      const confirmar = pregunta(false);
      const pdf = new File(['x'], 'acuse.pdf', { type: 'application/pdf' });
      c.obligado.set(true);
      c.archivo.set(pdf);
      c.obligado.set(false);
      c.guardar();
      await esperar();
      expect(confirmar).toHaveBeenCalledWith(
        expect.objectContaining({ mensaje: 'Se descartará el archivo que elegiste.' }),
      );
      expect(servicio.guardar).not.toHaveBeenCalled();
      expect(c.archivo()).toBe(pdf);
    });

    it('sin PDF no pregunta y guarda', async () => {
      const { c } = abrir(false);
      const confirmar = pregunta(false);
      c.obligado.set(false);
      c.guardar();
      expect(confirmar).not.toHaveBeenCalled();
      expect(servicio.guardar).toHaveBeenCalledWith(8, false, null);
    });

    it('un guardado tardío no navega si el componente ya se destruyó', () => {
      const tardia = new Subject<unknown>();
      servicio.guardar.mockReturnValue(tardia);
      const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      const { fixture, c } = crear();
      c.obligado.set(false);
      c.guardar();
      fixture.destroy();
      tardia.next({ requiereCargarEvidencia: false, tieneArchivo: false });
      expect(navegar).not.toHaveBeenCalled();
    });
  });

  describe('respuesta inicial', () => {
    const marcadas = (el: HTMLElement) =>
      Array.from(el.querySelectorAll<HTMLInputElement>('input[type="radio"]')).filter(
        (r) => r.checked,
      );

    it('sin respuesta guardada arranca en «No», como el sistema anterior', () => {
      const { c, el } = crear();
      expect(c.obligado()).toBe(false);
      expect(marcadas(el).length).toBe(1);
      expect(el.querySelector('.eleccion__pista')).toBeNull();
      expect(el.querySelector('.eleccion .pastilla')).not.toBeNull();
      expect(el.querySelector('.fiscal__supuestos')?.textContent).toContain(
        'Se presenta declaración anual durante el mes de abril',
      );
    });

    it('al elegir «Sí» queda una sola opción marcada', () => {
      const { c, fixture, el } = crear();
      c.obligado.set(true);
      fixture.detectChanges();
      expect(marcadas(el).length).toBe(1);
    });

    it('con «No» guardado se respeta', () => {
      servicio.obtener.mockReturnValue(of({ requiereCargarEvidencia: false, tieneArchivo: false }));
      const { c, el } = crear();
      expect(c.obligado()).toBe(false);
      expect(el.querySelector('.eleccion__pista')).toBeNull();
    });

    it('en solo lectura sin respuesta muestra «No» y sin el texto de elegir', () => {
      estado.resumen.set({ editable: false });
      const { c, el } = crear();
      expect(c.obligado()).toBe(false);
      expect(marcadas(el).length).toBe(1);
      expect(el.querySelector('.eleccion__pista')).toBeNull();
    });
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
    const { el, fixture } = crear();
    fixture.detectChanges();
    expect(el.querySelector('button[type="submit"]')).toBeNull();
    expect(el.textContent).toContain('Ver acuse guardado');
  });

  it('en periodo de aclaración muestra el cuadro de aclaración', () => {
    estado.resumen.set({ editable: false, aclaracion: 'disponible' });
    const { el } = crear();
    expect(el.querySelector('app-aclaracion-seccion')).not.toBeNull();
  });

  describe('acuse dentro de la página', () => {
    const guardado = { requiereCargarEvidencia: true, tieneArchivo: true, archivoPerdido: false };
    const abrir = (tipo = 'application/pdf') => {
      servicio.obtener.mockReturnValue(of(guardado));
      servicio.archivo.mockReturnValue(of(new Blob(['x'], { type: tipo })));
      const r = crear();
      r.fixture.detectChanges();
      return r;
    };

    it('PDF en un iframe y se revoca la URL al destruir', () => {
      const { el, fixture } = abrir();
      expect(el.querySelector('iframe')?.getAttribute('src')).toBe('blob:acuse');
      expect(el.textContent).toContain('Ver acuse guardado');
      fixture.destroy();
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:acuse');
    });

    it('imagen en un img', () => {
      const { el } = abrir('image/png');
      expect(el.querySelector('img')?.alt).toBe('Acuse de la declaración fiscal');
      expect(el.querySelector('iframe')).toBeNull();
      expect(el.textContent).toContain('Ver acuse guardado');
    });

    it.each(['application/msword', 'text/html', 'image/svg+xml', ''])(
      'tipo «%s»: no se muestra, solo se descarga',
      (tipo) => {
        const { el } = abrir(tipo);
        expect(el.querySelector('iframe, img')).toBeNull();
        expect(URL.createObjectURL).not.toHaveBeenCalled();
        expect(el.textContent).toContain('Descargar acuse');
        expect(el.textContent).not.toContain('Ver acuse guardado');
      },
    );

    it('si falla avisa y «Reintentar» lo vuelve a pedir', () => {
      servicio.obtener.mockReturnValue(of(guardado));
      servicio.archivo.mockReturnValue(throwError(() => new Error('x')));
      const { el, fixture } = crear();
      fixture.detectChanges();
      expect(el.textContent).toContain('No se pudo mostrar el acuse.');
      expect(el.querySelector('button[type="submit"]')).not.toBeNull();

      servicio.archivo.mockReturnValue(of(new Blob(['x'], { type: 'application/pdf' })));
      Array.from(el.querySelectorAll('button'))
        .find((b) => b.textContent?.includes('Reintentar'))
        ?.click();
      fixture.detectChanges();
      expect(el.querySelector('iframe')).not.toBeNull();
    });

    it('al cambiar de declaración suelta la URL e ignora la respuesta tardía', () => {
      const tardia = new Subject<Blob>();
      servicio.obtener.mockReturnValue(of(guardado));
      servicio.archivo.mockReturnValue(tardia);
      const { el, fixture } = crear();
      fixture.detectChanges();
      servicio.obtener.mockReturnValue(of({ ...guardado, tieneArchivo: false }));
      estado.declaracionId.set(9);
      fixture.detectChanges();
      tardia.next(new Blob(['x'], { type: 'application/pdf' }));
      fixture.detectChanges();
      expect(URL.createObjectURL).not.toHaveBeenCalled();
      expect(el.querySelector('iframe')).toBeNull();
    });

    it('guardar un archivo nuevo vuelve a cargar; guardar «No» lo quita', async () => {
      vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      servicio.guardar.mockReturnValue(of({ ...guardado }));
      const { c, fixture } = abrir();
      c.archivo.set(new File(['%PDF'], 'a.pdf', { type: 'application/pdf' }));
      c.guardar();
      fixture.detectChanges();
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:acuse');
      expect(servicio.archivo).toHaveBeenCalledTimes(2);

      servicio.guardar.mockReturnValue(of({ ...guardado, tieneArchivo: false }));
      vi.spyOn(TestBed.inject(ConfirmacionService), 'confirmar').mockResolvedValue(true);
      c.obligado.set(false);
      c.guardar();
      await new Promise((r) => setTimeout(r));
      fixture.detectChanges();
      expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
      expect(servicio.archivo).toHaveBeenCalledTimes(2);
    });

    it.each([
      [true, 'No se encontró el archivo del acuse. Vuelve a adjuntarlo.'],
      [false, 'No se encontró el archivo del acuse.'],
    ])('archivo perdido (editable: %s)', (editable, texto) => {
      estado.resumen.set({ editable });
      servicio.obtener.mockReturnValue(
        of({ requiereCargarEvidencia: true, tieneArchivo: false, archivoPerdido: true }),
      );
      const { el } = crear();
      const aviso = el.querySelector('.fiscal__archivo [role="alert"]')?.textContent;
      expect(aviso?.replace(/\s+/g, ' ').trim()).toBe(texto);
      expect(el.textContent).not.toContain('No se adjuntó acuse.');
      expect(servicio.archivo).not.toHaveBeenCalled();
    });
  });
});
