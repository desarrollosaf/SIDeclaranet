import { ConfigService } from '@nestjs/config';
import { SesionesCerradasService } from './sesiones-cerradas.service';

describe('SesionesCerradasService', () => {
  const crear = (segundos?: number) =>
    new SesionesCerradasService({
      get: () => segundos,
    } as unknown as ConfigService);

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('recuerda la sesión cerrada y no las demás', () => {
    const servicio = crear(3600);
    servicio.cerrar('a');
    expect(servicio.estaCerrada('a')).toBe(true);
    expect(servicio.estaCerrada('b')).toBe(false);
  });

  it('purga las vencidas al cerrar otra', () => {
    const servicio = crear(3600);
    servicio.cerrar('a');
    jest.advanceTimersByTime(3600_000 - 1);
    servicio.cerrar('b');
    expect(servicio.estaCerrada('a')).toBe(true);
    jest.advanceTimersByTime(1);
    servicio.cerrar('c');
    expect(servicio.estaCerrada('a')).toBe(false);
    expect(servicio.tamano).toBe(2);
  });

  it('sin configuración recuerda 2 horas', () => {
    const servicio = crear();
    servicio.cerrar('a');
    jest.advanceTimersByTime(7200_000 - 1);
    servicio.cerrar('b');
    expect(servicio.estaCerrada('a')).toBe(true);
    jest.advanceTimersByTime(1);
    servicio.cerrar('c');
    expect(servicio.estaCerrada('a')).toBe(false);
  });
});
