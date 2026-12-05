import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AclaracionesService, SeccionAclaracion } from '../../core/services/aclaraciones.service';
import { ToastService } from '../../core/services/toast.service';
import { AclaracionSeccion } from './aclaracion-seccion';

describe('AclaracionSeccion', () => {
  const servicio = { listar: vi.fn(), guardar: vi.fn(), archivoFiscal: vi.fn() };
  const toast = { success: vi.fn(), errorHttp: vi.fn() };
  const seccion = (extra: Partial<SeccionAclaracion> = {}): SeccionAclaracion => ({
    clave: 'vehiculos',
    nombre: 'Vehículos',
    observaciones: null,
    tieneArchivo: false,
    ...extra,
  });

  const crear = (clave: string, dada: SeccionAclaracion | null) => {
    const fixture = TestBed.createComponent(AclaracionSeccion);
    fixture.componentRef.setInput('declaracionId', 50);
    fixture.componentRef.setInput('clave', clave);
    fixture.componentRef.setInput('seccion', dada);
    fixture.detectChanges();
    const c = fixture.componentInstance as unknown as {
      texto: { set: (v: string) => void };
      archivo: { set: (f: File | null) => void };
      guardar: () => void;
    };
    return { fixture, c, el: fixture.nativeElement as HTMLElement };
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: AclaracionesService, useValue: servicio },
        { provide: ToastService, useValue: toast },
      ],
    });
  });

  it('con la sección dada no consulta al servidor y muestra su texto', async () => {
    const { fixture, el } = crear('vehiculos', seccion({ observaciones: 'Vendido' }));
    await fixture.whenStable();
    expect(servicio.listar).not.toHaveBeenCalled();
    expect((el.querySelector('textarea') as HTMLTextAreaElement).value).toBe('Vendido');
  });

  it('sin la sección la busca en la lista de la declaración', () => {
    servicio.listar.mockReturnValue(
      of({ estado: 'disponible', secciones: [seccion({ observaciones: 'Hola' })] }),
    );
    crear('vehiculos', null);
    expect(servicio.listar).toHaveBeenCalledWith(50);
  });

  it('guarda el texto y avisa a quien lo usa', () => {
    const guardada = seccion({ observaciones: 'Nuevo' });
    servicio.guardar.mockReturnValue(of(guardada));
    const { fixture, c } = crear('vehiculos', seccion());
    const emitido = vi.fn();
    fixture.componentInstance.guardada.subscribe(emitido);
    c.texto.set('  Nuevo ');
    c.guardar();
    expect(servicio.guardar).toHaveBeenCalledWith(50, 'vehiculos', 'Nuevo', null);
    expect(emitido).toHaveBeenCalledWith(guardada);
    expect(toast.success).toHaveBeenCalled();
  });

  it('no guarda si no hay cambios', () => {
    const { c } = crear('vehiculos', seccion({ observaciones: 'Igual' }));
    c.texto.set('Igual');
    c.guardar();
    expect(servicio.guardar).not.toHaveBeenCalled();
  });

  it('solo la declaración fiscal ofrece adjuntar PDF', () => {
    expect(crear('vehiculos', seccion()).el.querySelector('app-file-upload')).toBeNull();
    expect(
      crear('declaracion-fiscal', seccion({ clave: 'declaracion-fiscal' })).el.querySelector(
        'app-file-upload',
      ),
    ).not.toBeNull();
  });

  it('en solo lectura no hay botón de guardar', () => {
    const fixture = TestBed.createComponent(AclaracionSeccion);
    fixture.componentRef.setInput('declaracionId', 50);
    fixture.componentRef.setInput('clave', 'vehiculos');
    fixture.componentRef.setInput('seccion', seccion());
    fixture.componentRef.setInput('soloLectura', true);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.btn--primary')).toBeNull();
  });
});
