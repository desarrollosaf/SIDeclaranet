import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { SeccionesService } from '../../../core/services/secciones.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmacionService } from '../../../shared/confirmacion/confirmacion.service';
import { SubListaSeccion } from '../secciones';
import { SubLista } from './sub-lista';

const definicion: SubListaSeccion = {
  clave: 'empleos',
  titulo: 'Empleos de la pareja',
  config: {
    clave: 'empleos',
    titulo: 'Empleo',
    ayuda: [],
    campos: [{ nombre: 'empresa', etiqueta: 'Empresa: *', tipo: 'texto', requerido: true }],
    columnas: [{ campo: 'empresa', titulo: 'Empresa' }],
  },
};

describe('SubLista', () => {
  const api = {
    obtenerSub: vi.fn(),
    agregarSub: vi.fn(),
    actualizarSub: vi.fn(),
    bajaSub: vi.fn(),
    catalogoDependiente: vi.fn(),
  };
  const confirmacion = { confirmar: vi.fn() };

  const crear = (registros: object[], catalogos = {}) => {
    api.obtenerSub.mockReturnValue(
      of({ clave: 'pareja', sub: 'empleos', editable: true, registros, catalogos }),
    );
    TestBed.configureTestingModule({
      providers: [
        { provide: SeccionesService, useValue: api },
        { provide: ToastService, useValue: { success: vi.fn(), errorHttp: vi.fn() } },
        { provide: ConfirmacionService, useValue: confirmacion },
      ],
    });
    const fixture = TestBed.createComponent(SubLista);
    fixture.componentRef.setInput('declaracionId', 5);
    fixture.componentRef.setInput('clave', 'pareja');
    fixture.componentRef.setInput('registroId', 2);
    fixture.componentRef.setInput('definicion', definicion);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => vi.clearAllMocks());

  it('carga la lista del registro padre y la muestra', () => {
    const fixture = crear([{ id: 8, empresa: 'ACME', tipoOperacionId: 1, enviado: false }]);
    expect(api.obtenerSub).toHaveBeenCalledWith(5, 'pareja', 2, 'empleos');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('ACME');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.ficha__titulo')?.textContent,
    ).toBe('ACME');
  });

  it('baja de un registro no enviado: solo confirmación, sin motivo', async () => {
    confirmacion.confirmar.mockImplementation(async (o: { alConfirmar: () => Promise<void> }) => {
      await o.alConfirmar();
      return true;
    });
    api.bajaSub.mockReturnValue(of({}));
    const fixture = crear([{ id: 8, empresa: 'ACME', tipoOperacionId: 1, enviado: false }]);
    await (
      fixture.componentInstance as unknown as { darDeBaja: (r: object) => Promise<void> }
    ).darDeBaja({ id: 8, enviado: false });
    expect(api.bajaSub).toHaveBeenCalledWith(5, 'pareja', 2, 'empleos', 8, undefined);
  });

  it('baja de un registro enviado abre el modal de motivo en lugar de confirmar', async () => {
    const fixture = crear([{ id: 8, empresa: 'ACME', tipoOperacionId: 1, enviado: true }], {
      motivosBaja: [{ id: 1, nombre: 'VENTA' }],
    });
    await (
      fixture.componentInstance as unknown as { darDeBaja: (r: object) => Promise<void> }
    ).darDeBaja({ id: 8, enviado: true });
    fixture.detectChanges();
    expect(confirmacion.confirmar).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-modal-baja')).not.toBeNull();
  });
});
