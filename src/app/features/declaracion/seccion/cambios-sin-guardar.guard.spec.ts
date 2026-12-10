import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService } from '../../../core/services/auth.service';
import { cambiosSinGuardarGuard } from './cambios-sin-guardar.guard';

const confirmarDescarte = vi.fn<() => boolean | Promise<boolean>>();

@Component({ standalone: true, template: 'pantalla' })
class Pantalla {
  confirmarDescarte = confirmarDescarte;
}

describe('cambiosSinGuardarGuard', () => {
  const sesion = { isAuthenticated: true };

  const iniciar = async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', component: Pantalla },
          { path: ':clave', component: Pantalla, canDeactivate: [cambiosSinGuardarGuard] },
        ]),
        { provide: AuthService, useValue: sesion },
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/uno');
    return harness;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    sesion.isAuthenticated = true;
  });

  it('sin cambios deja salir sin preguntar', async () => {
    confirmarDescarte.mockReturnValue(true);
    const harness = await iniciar();
    await harness.navigateByUrl('/login');
    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('con cambios y descartando deja salir', async () => {
    confirmarDescarte.mockResolvedValue(true);
    const harness = await iniciar();
    await harness.navigateByUrl('/login');
    expect(confirmarDescarte).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('con cambios y cancelando se queda en la sección', async () => {
    confirmarDescarte.mockResolvedValue(false);
    const harness = await iniciar();
    await harness.navigateByUrl('/login');
    expect(confirmarDescarte).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(Router).url).toBe('/uno');
  });

  it('pregunta también al pasar de una clave a otra con el mismo componente reutilizado', async () => {
    confirmarDescarte.mockResolvedValue(false);
    const harness = await iniciar();
    const antes = harness.routeDebugElement?.componentInstance;

    await harness.navigateByUrl('/dos');
    expect(confirmarDescarte).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(Router).url).toBe('/uno');

    confirmarDescarte.mockResolvedValue(true);
    await harness.navigateByUrl('/dos');
    expect(confirmarDescarte).toHaveBeenCalledTimes(2);
    expect(TestBed.inject(Router).url).toBe('/dos');
    // Confirma que se trata de la misma instancia (ruta reutilizada), que es el caso de Seccion.
    expect(harness.routeDebugElement?.componentInstance).toBe(antes);
  });

  it('sin sesión no pregunta', async () => {
    confirmarDescarte.mockResolvedValue(false);
    const harness = await iniciar();
    sesion.isAuthenticated = false;
    await harness.navigateByUrl('/login');
    expect(confirmarDescarte).not.toHaveBeenCalled();
    expect(TestBed.inject(Router).url).toBe('/login');
  });
});
