import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { DeclaracionesService } from '../../../core/services/declaraciones.service';
import { EncabezadoDeclaracionService } from '../../../core/services/encabezado-declaracion.service';
import { ToastService } from '../../../core/services/toast.service';
import { DeclaracionEstado } from '../declaracion-estado';
import { DeclaracionMarco } from './declaracion-marco';

describe('DeclaracionMarco', () => {
  const pdf = vi.fn();
  const vista = vi.fn();
  const resumen = signal<object | null>(null);
  const estado = {
    iniciar: vi.fn(),
    resumen,
    secciones: signal([]),
    visibles: signal<object[]>([]),
    avance: signal({ hechas: 0, total: 0 }),
    error: signal(false),
  };

  const crear = (datos: object) => {
    resumen.set(datos);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DeclaracionesService, useValue: { pdf, vista } },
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
    Array.from(el.querySelectorAll('.menu__accion')).map((b) => b.textContent?.trim());

  beforeEach(() => {
    vi.clearAllMocks();
    estado.visibles.set([]);
  });

  const sec = (clave: string, grupo: string, estadoSec: string) => ({
    clave,
    nombre: clave,
    grupo,
    estado: estadoSec,
    disponible: true,
    visible: true,
  });

  it('cada grupo es una tarjeta con su contador; el incompleto queda abierto sin poder plegarse', () => {
    estado.visibles.set([
      sec('datos-generales', 'patrimonial', 'capturada'),
      sec('domicilio', 'patrimonial', 'ninguno'),
      sec('donativos', 'intereses', 'capturada'),
      sec('viajes', 'intereses', 'pendiente'),
    ]);
    const el = crear({ editable: true, aclaracion: 'no-disponible' });
    const grupos = Array.from(el.querySelectorAll('.grupo'));
    expect(grupos.map((g) => g.querySelector('.grupo__contador')?.textContent?.trim())).toEqual([
      '2 de 2',
      '1 de 2',
    ]);
    // Patrimonial completo: plegado, con botón para desplegarlo.
    expect(grupos[0].classList).toContain('grupo--completo');
    expect(grupos[0].querySelector('.menu__lista')).toBeNull();
    expect(grupos[0].textContent).toContain('Todas capturadas');
    // Intereses incompleto: siempre abierto y sin botón para plegarlo.
    expect(grupos[1].querySelectorAll('.menu__item').length).toBe(2);
    expect(grupos[1].querySelector('button.grupo__boton')).toBeNull();
  });

  it('un grupo completo se despliega y se vuelve a plegar a mano', () => {
    estado.visibles.set([sec('datos-generales', 'patrimonial', 'capturada')]);
    const el = crear({ editable: true, aclaracion: 'no-disponible' });
    el.querySelector<HTMLButtonElement>('.grupo__plegado')!.click();
    TestBed.tick();
    expect(el.querySelector('.grupo .menu__lista')).not.toBeNull();
    // Desplegado: el contador cambia por el botón de plegar.
    expect(el.querySelector('.grupo__contador')).toBeNull();
    expect(el.querySelector('.grupo__plegar')).not.toBeNull();
    el.querySelector<HTMLButtonElement>('button.grupo__boton')!.click();
    TestBed.tick();
    expect(el.querySelector('.grupo .menu__lista')).toBeNull();
    expect(el.querySelector('.grupo__contador')?.textContent?.trim()).toBe('1 de 1');
  });

  it('editable: Ver declaración y Enviar declaración; sin Aclaraciones', () => {
    const el = crear({ editable: true, aclaracion: 'no-disponible', tipoMovimiento: 'Inicial' });
    expect(textos(el)).toEqual([
      'Ver declaración',
      'Enviar declaración',
      'Salir de la declaración',
    ]);
    expect(el.querySelector('a[href="/declaraciones/5/enviar"]')).not.toBeNull();
  });

  it('enviada con aclaración disponible: muestra Aclaraciones y no Enviar', () => {
    const el = crear({ editable: false, aclaracion: 'disponible', tipoMovimiento: 'Inicial' });
    expect(textos(el)).toEqual(['Ver declaración', 'Aclaraciones', 'Salir de la declaración']);
    expect(el.querySelector('a[href="/declaraciones/5/aclaraciones"]')).not.toBeNull();
  });

  it('Ver declaración en captura abre la página web en otra pestaña, sin pedir el PDF', () => {
    const html = '<html><body>datos</body></html>';
    vista.mockReturnValue(of(html));
    // Documento vacío: el paginador no encuentra la hoja y no cambia nada.
    const doc = window.document.implementation.createHTMLDocument('');
    const abrirDoc = vi.spyOn(doc, 'open').mockImplementation(() => doc as never);
    const escribir = vi.spyOn(doc, 'write').mockImplementation(() => undefined);
    const cerrar = vi.spyOn(doc, 'close').mockImplementation(() => undefined);
    const paginar = vi.spyOn(doc, 'querySelector');
    const abrir = vi.spyOn(window, 'open').mockReturnValue({ document: doc } as unknown as Window);
    const el = crear({ editable: true, aclaracion: 'no-disponible', tipoMovimiento: 'Inicial' });
    el.querySelector<HTMLButtonElement>('button.menu__accion')!.click();
    expect(abrir).toHaveBeenCalledWith('', '_blank');
    expect(vista).toHaveBeenCalledWith(5);
    expect(abrirDoc).toHaveBeenCalled();
    expect(escribir).toHaveBeenCalledWith(html);
    // Se pagina después de cerrar el documento.
    expect(paginar).toHaveBeenCalledWith('.hoja');
    expect(paginar.mock.invocationCallOrder[0]).toBeGreaterThan(cerrar.mock.invocationCallOrder[0]);
    expect(pdf).not.toHaveBeenCalled();
  });

  it('Ver declaración ya enviada pide el PDF y lo abre', () => {
    const blob = new Blob(['x'], { type: 'application/pdf' });
    pdf.mockReturnValue(of(blob));
    const abrir = vi.spyOn(window, 'open').mockReturnValue(null);
    URL.createObjectURL = vi.fn(() => 'blob:x');
    const el = crear({ editable: false, aclaracion: 'no-disponible', tipoMovimiento: 'Inicial' });
    el.querySelector<HTMLButtonElement>('button.menu__accion')!.click();
    expect(vista).not.toHaveBeenCalled();
    expect(pdf).toHaveBeenCalledWith(5);
    expect(abrir).toHaveBeenCalledWith('blob:x', '_blank');
  });

  it('el título va en la barra superior como en el viejo: tipo corto y estado de entrega', () => {
    crear({ tipoMovimientoId: 3, tipoMovimiento: 'Modificación', estatus: 'Pendiente' });
    expect(TestBed.inject(EncabezadoDeclaracionService).actual()).toEqual({
      titulo: 'Declaración de Situación Patrimonial y de Intereses',
      tipo: 'Por Modificación',
      estado: '(Pendiente de entrega)',
    });
  });

  it('el tipo 5 se titula Declaración de Intereses', () => {
    crear({ tipoMovimientoId: 5, tipoMovimiento: 'Intereses', estatus: 'Pendiente' });
    expect(TestBed.inject(EncabezadoDeclaracionService).actual()?.titulo).toBe(
      'Declaración de Intereses',
    );
  });
});
