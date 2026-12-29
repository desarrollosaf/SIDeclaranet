import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AclaracionesService } from '../../../core/services/aclaraciones.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmacionService } from '../../../shared/confirmacion/confirmacion.service';
import { DeclaracionEstado } from '../declaracion-estado';
import { Aclaraciones } from './aclaraciones';

describe('Aclaraciones', () => {
  const servicio = { listar: vi.fn(), guardar: vi.fn(), enviar: vi.fn(), archivoFiscal: vi.fn() };
  const toast = { success: vi.fn(), errorHttp: vi.fn() };
  const confirmacion = { confirmar: vi.fn() };
  const estado = {
    declaracionId: signal<number | null>(8),
    resumen: signal<{ tipoMovimientoId: number } | null>(null),
  };
  const secciones = [
    {
      clave: 'datos-generales',
      nombre: 'Datos generales',
      observaciones: 'Algo',
      tieneArchivo: false,
    },
    { clave: 'vehiculos', nombre: 'Vehículos', observaciones: null, tieneArchivo: false },
  ];

  const crear = () => {
    const fixture = TestBed.createComponent(Aclaraciones);
    fixture.detectChanges();
    return {
      fixture,
      c: fixture.componentInstance as unknown as { enviar: () => Promise<void> },
      el: fixture.nativeElement as HTMLElement,
    };
  };

  beforeEach(() => {
    vi.clearAllMocks();
    estado.resumen.set({ tipoMovimientoId: 3 });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AclaracionesService, useValue: servicio },
        { provide: ToastService, useValue: toast },
        { provide: ConfirmacionService, useValue: confirmacion },
        { provide: DeclaracionEstado, useValue: estado },
      ],
    });
  });

  it('en periodo muestra un cuadro por sección y el botón de enviar', () => {
    servicio.listar.mockReturnValue(of({ estado: 'disponible', secciones }));
    const { el } = crear();
    expect(el.querySelectorAll('app-aclaracion-seccion').length).toBe(2);
    expect(el.textContent).toContain('Enviar aclaración');
  });

  const textos = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ');

  it('en periodo muestra el aviso, el artículo 41 y la protesta antes de la lista', () => {
    servicio.listar.mockReturnValue(of({ estado: 'disponible', secciones }));
    const t = textos(crear().el);
    const posiciones = [
      '¡AVISO IMPORTANTE!',
      'DE CLIC AL BOTÓN GUARDAR.',
      'Las declaraciones presentadas en el Sistema, serán definitivas',
      'Con fundamento en el artículo 41',
      'lo realizo en el siguiente tenor:',
      'Datos generales',
    ].map((x) => t.indexOf(x));
    expect(posiciones).not.toContain(-1);
    expect(posiciones).toEqual([...posiciones].sort((a, b) => a - b));
  });

  it('en una de intereses no muestra el artículo 41, pero sí el aviso y la protesta', () => {
    estado.resumen.set({ tipoMovimientoId: 5 });
    servicio.listar.mockReturnValue(of({ estado: 'disponible', secciones }));
    const t = textos(crear().el);
    expect(t).not.toContain('serán definitivas');
    expect(t).toContain('¡AVISO IMPORTANTE!');
    expect(t).toContain('BAJO PROTESTA DE DECIR VERDAD');
  });

  it('fuera de periodo no muestra esos textos', () => {
    servicio.listar.mockReturnValue(of({ estado: 'enviada', secciones }));
    const t = textos(crear().el);
    expect(t).not.toContain('¡AVISO IMPORTANTE!');
    expect(t).not.toContain('BAJO PROTESTA');
  });

  it('ya enviada: avisa y solo muestra las secciones aclaradas, sin enviar', () => {
    servicio.listar.mockReturnValue(of({ estado: 'enviada', secciones }));
    const { el } = crear();
    expect(el.textContent).toContain('ya fue enviada');
    expect(el.querySelectorAll('app-aclaracion-seccion').length).toBe(1);
    expect(el.textContent).not.toContain('Enviar aclaración');
  });

  it('enviar pide confirmación y regresa al inicio', async () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    servicio.listar.mockReturnValue(of({ estado: 'disponible', secciones }));
    servicio.enviar.mockReturnValue(of({ fechaEnvioAclaracion: '2026-06-03' }));
    confirmacion.confirmar.mockImplementation(
      async (o: { alConfirmar: () => Promise<unknown> }) => {
        await o.alConfirmar();
        return true;
      },
    );
    const { c } = crear();
    await c.enviar();
    expect(servicio.enviar).toHaveBeenCalledWith(8);
    expect(navegar).toHaveBeenCalledWith(['/home']);
  });

  it('si cancela no envía', async () => {
    servicio.listar.mockReturnValue(of({ estado: 'disponible', secciones }));
    confirmacion.confirmar.mockResolvedValue(false);
    const { c } = crear();
    await c.enviar();
    expect(servicio.enviar).not.toHaveBeenCalled();
  });
});
