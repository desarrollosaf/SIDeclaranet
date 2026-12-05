import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import {
  DeclaracionResumen,
  DeclaracionesService,
} from '../../core/services/declaraciones.service';
import { ToastService } from '../../core/services/toast.service';
import { Home, estadoDeclaracion, avisoPdf, estatusVisual, textoAclaracion } from './home';

const resumen = (extra: Partial<DeclaracionResumen> = {}): DeclaracionResumen => ({
  id: 1,
  tipoMovimientoId: 1,
  tipoMovimiento: 'Inicial',
  estatusId: 1,
  estatus: 'Iniciada',
  obligado: true,
  fechaDeclaracion: '2026-05-01',
  fechaEnvio: null,
  version: 'completa',
  editable: true,
  aclaracion: 'no-disponible',
  pdfDisponibleDesde: null,
  ...extra,
});

describe('Home (mis declaraciones)', () => {
  const servicio = { misDeclaraciones: vi.fn(), pdf: vi.fn() };
  const toast = { errorHttp: vi.fn() };

  const crear = () => {
    const fixture = TestBed.createComponent(Home);
    const c = fixture.componentInstance as unknown as {
      filas: () => DeclaracionResumen[];
      conError: () => boolean;
      acciones: { etiqueta: string; visible?: (d: DeclaracionResumen) => boolean }[];
      continuar: (d: DeclaracionResumen) => void;
      aclaraciones: (d: DeclaracionResumen) => void;
    };
    return c;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    servicio.misDeclaraciones.mockReturnValue(of([resumen()]));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DeclaracionesService, useValue: servicio },
        { provide: ToastService, useValue: toast },
      ],
    });
  });

  it('el estado va en mayúsculas como el sistema anterior', () => {
    expect(estadoDeclaracion(resumen())).toBe('OBLIGADO - INICIADA');
    expect(estadoDeclaracion(resumen({ obligado: false, estatus: 'Enviada' }))).toBe(
      'NO OBLIGADO - ENVIADA',
    );
  });

  it('el chip es verde solo cuando ya se envió', () => {
    expect(estatusVisual(resumen()).tono).toBe('aviso');
    expect(estatusVisual(resumen({ fechaEnvio: '2026-05-02' })).tono).toBe('ok');
  });

  it('carga las declaraciones al abrir', () => {
    const c = crear();
    expect(servicio.misDeclaraciones).toHaveBeenCalledTimes(1);
    expect(c.filas()).toHaveLength(1);
  });

  it('muestra el error si falla la consulta', () => {
    servicio.misDeclaraciones.mockReturnValue(throwError(() => new Error('x')));
    const c = crear();
    expect(c.conError()).toBe(true);
    expect(toast.errorHttp).toHaveBeenCalled();
  });

  it('ofrece Continuar solo si es editable, PDF si fue enviada y Aclaraciones si está disponible', () => {
    const c = crear();
    const visibles = (d: DeclaracionResumen) =>
      c.acciones.filter((a) => a.visible?.(d) ?? true).map((a) => a.etiqueta);
    expect(visibles(resumen())).toEqual(['Continuar']);
    expect(visibles(resumen({ editable: false, estatusId: 3, estatus: 'Enviada' }))).toEqual([
      'Ver PDF',
    ]);
    expect(visibles(resumen({ editable: false, estatusId: 3, aclaracion: 'disponible' }))).toEqual([
      'Ver PDF',
      'Aclaraciones',
    ]);
  });

  it('Continuar y Aclaraciones navegan a URLs limpias', () => {
    const c = crear();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    c.continuar(resumen({ id: 15 }));
    c.aclaraciones(resumen({ id: 15 }));
    expect(navegar).toHaveBeenNthCalledWith(1, ['/declaraciones', 15]);
    expect(navegar).toHaveBeenNthCalledWith(2, ['/declaraciones', 15, 'aclaraciones']);
  });
});

describe('textoAclaracion', () => {
  it('muestra el estado de la aclaración como el sistema anterior', () => {
    expect(textoAclaracion(resumen({ aclaracion: 'enviada' }))).toBe('ACLARACIÓN ENVIADA');
    expect(textoAclaracion(resumen({ aclaracion: 'disponible' }))).toBe('DISPONIBLE');
    expect(textoAclaracion(resumen())).toBe('NO DISPONIBLE');
  });
});

describe('avisoPdf', () => {
  it('avisa desde cuándo se verá el PDF de una modificación', () => {
    expect(avisoPdf(resumen({ pdfDisponibleDesde: '1 de mayo de 2026' }))).toBe(
      'Podrá visualizar su declaración a partir del 1 de mayo de 2026',
    );
    expect(avisoPdf(resumen())).toBe('');
  });
});
