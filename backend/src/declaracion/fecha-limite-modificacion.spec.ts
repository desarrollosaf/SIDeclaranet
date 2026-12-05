import {
  antesDeFechaLimite,
  fechaLimitePendiente,
  textoFechaLimite,
} from './fecha-limite-modificacion';

describe('fecha límite de modificación', () => {
  it('solo aplica a modificaciones antes de la fecha', () => {
    expect(antesDeFechaLimite(3, '2026-05-01', '2026-04-30')).toBe(true);
    expect(antesDeFechaLimite(3, '2026-05-01', '2026-05-01')).toBe(false);
    expect(antesDeFechaLimite(1, '2026-05-01', '2026-04-30')).toBe(false);
    expect(antesDeFechaLimite(5, '2026-05-01', '2026-04-30')).toBe(false);
  });

  it('sin fecha configurada (o mal escrita) no hay límite', () => {
    expect(antesDeFechaLimite(3, null, '2026-01-01')).toBe(false);
    expect(antesDeFechaLimite(3, '01/05/2026', '2026-01-01')).toBe(false);
  });

  it('escribe la fecha como el sistema anterior', () => {
    expect(textoFechaLimite('2026-05-01')).toBe('1 de mayo de 2026');
    expect(textoFechaLimite('2027-12-15')).toBe('15 de diciembre de 2027');
  });

  it('fechaLimitePendiente devuelve la fecha solo si todavía no llega', () => {
    expect(fechaLimitePendiente(3, '2026-05-01', '2026-04-30')).toBe(
      '2026-05-01',
    );
    expect(fechaLimitePendiente(3, '2026-05-01', '2026-05-01')).toBeNull();
    expect(fechaLimitePendiente(1, '2026-05-01', '2026-04-30')).toBeNull();
    expect(fechaLimitePendiente(3, null, '2026-04-30')).toBeNull();
  });
});
