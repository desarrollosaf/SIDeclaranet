import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { SolicitudService } from '../../core/services/solicitud.service';
import { SolicitudDetalle } from './solicitud-detalle';

describe('SolicitudDetalle', () => {
  const servicio = { detalle: vi.fn(), pdf: vi.fn() };

  const crear = async () => {
    const fixture = TestBed.createComponent(SolicitudDetalle);
    fixture.componentRef.setInput('token', 'tok123');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SolicitudService, useValue: servicio }],
    });
  });

  it('consulta con el token y muestra los datos y el PDF de la declaración', async () => {
    servicio.pdf.mockReturnValue(of(new Blob(['%PDF'], { type: 'application/pdf' })));
    servicio.detalle.mockReturnValue(
      of({
        declaracionId: 1,
        fechaDeclaracion: '2025-05-01',
        tipoMovimiento: 'MODIFICACIÓN',
        nombre: 'ANA LOPEZ',
      }),
    );
    const el = await crear();
    expect(servicio.detalle).toHaveBeenCalledWith('tok123');
    const texto = el.textContent ?? '';
    expect(texto).toContain('ANA LOPEZ');
    expect(texto).toContain('MODIFICACIÓN');
    expect(texto).toContain('2025-05-01');
    expect(servicio.pdf).toHaveBeenCalledWith('tok123');
    expect(el.querySelector('iframe.pdf-visor')?.getAttribute('src')).toMatch(/^blob:/);
    expect(texto).toContain('Descargar PDF');
  });

  it('si el PDF falla muestra el error y permite reintentar', async () => {
    servicio.detalle.mockReturnValue(
      of({ declaracionId: 1, fechaDeclaracion: null, tipoMovimiento: 'INICIAL', nombre: 'ANA' }),
    );
    servicio.pdf.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );
    const el = await crear();
    expect(el.querySelector('.auth-error')?.textContent).toContain('No se pudo generar el PDF');
    expect(el.querySelector('iframe')).toBeNull();
  });

  it('muestra el mensaje de caducidad y el enlace para solicitar otro', async () => {
    const mensaje = 'El enlace ha caducado, solicita uno nuevo.';
    servicio.detalle.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 410, error: { message: mensaje } })),
    );
    const el = await crear();
    expect(servicio.pdf).not.toHaveBeenCalled();
    expect(el.querySelector('.auth-error')?.textContent).toContain(mensaje);
    expect(el.querySelector('a.submit--enlace')?.getAttribute('href')).toBe('/solicitud');
  });
});
