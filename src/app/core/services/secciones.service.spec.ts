import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SeccionesService } from './secciones.service';

describe('SeccionesService', () => {
  let servicio: SeccionesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(SeccionesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('baja sin motivo no manda cuerpo', () => {
    servicio.baja(7, 'vehiculos', 3).subscribe();
    const req = http.expectOne('/api/declaraciones/7/secciones/vehiculos/3');
    expect(req.request.method).toBe('DELETE');
    expect(req.request.body).toBeNull();
    req.flush({});
  });

  it('baja con motivo manda { motivoBajaId, motivoBaja } en el cuerpo', () => {
    servicio.baja(7, 'vehiculos', 3, { motivoBajaId: 4, motivoBaja: 'REGALO' }).subscribe();
    const req = http.expectOne('/api/declaraciones/7/secciones/vehiculos/3');
    expect(req.request.body).toEqual({ motivoBajaId: 4, motivoBaja: 'REGALO' });
    req.flush({});
  });

  it('catalogoDependiente pide /catalogos/:nombre con el parámetro padre', () => {
    servicio.catalogoDependiente('municipios', 15).subscribe();
    const req = http.expectOne((r) => r.url === '/api/catalogos/municipios');
    expect(req.request.params.get('padre')).toBe('15');
    req.flush([]);
  });

  it('las sublistas usan .../:clave/:registroId/:sub', () => {
    servicio.obtenerSub(7, 'pareja', 2, 'empleos').subscribe();
    http.expectOne('/api/declaraciones/7/secciones/pareja/2/empleos').flush({});

    servicio.agregarSub(7, 'pareja', 2, 'empleos', { a: 1 }).subscribe();
    const alta = http.expectOne('/api/declaraciones/7/secciones/pareja/2/empleos');
    expect(alta.request.method).toBe('POST');
    alta.flush({});

    servicio.actualizarSub(7, 'pareja', 2, 'empleos', 9, { a: 2 }).subscribe();
    const cambio = http.expectOne('/api/declaraciones/7/secciones/pareja/2/empleos/9');
    expect(cambio.request.method).toBe('PUT');
    cambio.flush({});

    servicio.bajaSub(7, 'pareja', 2, 'empleos', 9, { motivoBajaId: 1 }).subscribe();
    const baja = http.expectOne('/api/declaraciones/7/secciones/pareja/2/empleos/9');
    expect(baja.request.method).toBe('DELETE');
    expect(baja.request.body).toEqual({ motivoBajaId: 1 });
    baja.flush({});
  });
});
