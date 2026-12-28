import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { SesionInactividadService } from '../../core/services/sesion-inactividad.service';
import { ToastService } from '../../core/services/toast.service';
import { Shell } from './shell';

describe('Shell: cerrar sesión', () => {
  let respuesta: Subject<void>;
  const auth = { currentUser: signal(null), cerrarSesion: vi.fn() };
  const toast = { error: vi.fn(), toasts: signal([]) };

  const crear = () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        { provide: ToastService, useValue: toast },
        { provide: SesionInactividadService, useValue: { iniciar: vi.fn(), detener: vi.fn() } },
      ],
    });
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const shell = TestBed.createComponent(Shell).componentInstance;
    return { shell, navegar };
  };

  beforeEach(() => {
    vi.clearAllMocks();
    respuesta = new Subject<void>();
    auth.cerrarSesion.mockReturnValue(respuesta);
  });

  it('va al login solo cuando el API responde, sin repetir con doble clic', () => {
    const { shell, navegar } = crear();
    shell.logout();
    shell.logout();
    expect(auth.cerrarSesion).toHaveBeenCalledTimes(1);
    expect(navegar).not.toHaveBeenCalled();
    respuesta.next();
    expect(navegar).toHaveBeenCalledWith('/login');
  });

  it('si falla se queda, avisa y permite reintentar', () => {
    const { shell, navegar } = crear();
    shell.logout();
    respuesta.error({ status: 500 });
    expect(navegar).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('No se pudo cerrar la sesión. Intenta de nuevo.');
    shell.logout();
    expect(auth.cerrarSesion).toHaveBeenCalledTimes(2);
  });

  it('sin red no duplica el aviso global', () => {
    const { shell, navegar } = crear();
    shell.logout();
    respuesta.error({ status: 0 });
    expect(navegar).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });
});
