import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { EnvioService } from './envio.service';

describe('EnvioService', () => {
  let servicio: EnvioService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(EnvioService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('estado consulta GET /declaraciones/:id/enviar', () => {
    let respuesta: unknown;
    servicio.estado(7).subscribe((r) => (respuesta = r));
    const req = http.expectOne('/api/declaraciones/7/enviar');
    expect(req.request.method).toBe('GET');
    const estado = {
      enviada: false,
      fechaEnvio: null,
      horaEnvio: null,
      faltantes: [],
      disponibleDesde: null,
    };
    req.flush(estado);
    expect(respuesta).toEqual(estado);
  });

  it('enviar hace POST /declaraciones/:id/enviar', () => {
    let respuesta: unknown;
    servicio.enviar(7).subscribe((r) => (respuesta = r));
    const req = http.expectOne('/api/declaraciones/7/enviar');
    expect(req.request.method).toBe('POST');
    const ok = { mensaje: 'ok', fechaEnvio: '2026-05-01', horaEnvio: '10:00:00' };
    req.flush(ok);
    expect(respuesta).toEqual(ok);
  });
});
