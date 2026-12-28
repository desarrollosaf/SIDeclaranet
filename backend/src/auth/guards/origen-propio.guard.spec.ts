import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { OrigenPropioGuard } from './origen-propio.guard';

describe('OrigenPropioGuard', () => {
  const contexto = (headers: Record<string, string>) =>
    ({
      switchToHttp: () => ({ getRequest: () => ({ headers }) }),
    }) as unknown as ExecutionContext;
  const guard = new OrigenPropioGuard();

  it('deja pasar con X-Declaranet: 1', () => {
    expect(guard.canActivate(contexto({ 'x-declaranet': '1' }))).toBe(true);
  });

  it.each<Record<string, string>>([{}, { 'x-declaranet': '0' }])(
    'rechaza %o (403)',
    (headers) => {
      expect(() => guard.canActivate(contexto(headers))).toThrow(
        new ForbiddenException('Solicitud no permitida'),
      );
    },
  );
});
