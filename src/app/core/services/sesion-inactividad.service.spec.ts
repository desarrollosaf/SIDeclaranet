import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from './auth.service';
import {
  RENOVAR_CADA_MS,
  REVISAR_CADA_MS,
  SesionInactividadService,
} from './sesion-inactividad.service';

describe('SesionInactividadService', () => {
  const auth = {
    token: 'abc' as string | null,
    expirado: false,
    logout: vi.fn(),
    renovar: vi.fn(() => of(undefined)),
  };
  const router = { navigate: vi.fn() };
  let servicio: SesionInactividadService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    auth.token = 'abc';
    auth.expirado = false;
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: router },
      ],
    });
    servicio = TestBed.inject(SesionInactividadService);
    servicio.iniciar();
  });

  afterEach(() => {
    servicio.detener();
    vi.useRealTimers();
  });

  it('al vencer el token cierra sesión y manda al login por inactividad', () => {
    auth.expirado = true;
    vi.advanceTimersByTime(REVISAR_CADA_MS);
    expect(auth.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { motivo: 'inactividad' },
    });
  });

  it('no hace nada mientras la sesión siga vigente', () => {
    vi.advanceTimersByTime(REVISAR_CADA_MS * 4);
    expect(auth.logout).not.toHaveBeenCalled();
  });

  it('los clics y teclas renuevan el plazo como máximo cada 5 minutos', () => {
    document.dispatchEvent(new MouseEvent('click'));
    expect(auth.renovar).not.toHaveBeenCalled();

    vi.advanceTimersByTime(RENOVAR_CADA_MS);
    document.dispatchEvent(new KeyboardEvent('keydown'));
    document.dispatchEvent(new MouseEvent('click'));
    expect(auth.renovar).toHaveBeenCalledTimes(1);
  });

  it('un clic con la sesión vencida cierra sesión en vez de renovar', () => {
    vi.advanceTimersByTime(RENOVAR_CADA_MS);
    auth.expirado = true;
    document.dispatchEvent(new MouseEvent('click'));
    expect(auth.renovar).not.toHaveBeenCalled();
    expect(auth.logout).toHaveBeenCalled();
  });

  it('detener quita los escuchas', () => {
    servicio.detener();
    vi.advanceTimersByTime(RENOVAR_CADA_MS);
    document.dispatchEvent(new MouseEvent('click'));
    expect(auth.renovar).not.toHaveBeenCalled();
  });
});
