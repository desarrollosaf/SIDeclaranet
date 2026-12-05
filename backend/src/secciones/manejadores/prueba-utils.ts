// Utilidades tipadas para specs: leer argumentos de mocks sin `any`.
export interface ArgConsulta {
  where: Record<string | symbol, unknown>;
  [clave: string]: unknown;
}

/** Primer argumento de la llamada `llamada` (0 por defecto) de un mock. */
export function argumentoLlamada<T = ArgConsulta>(
  mock: unknown,
  llamada = 0,
): T {
  return (mock as jest.Mock<unknown, unknown[]>).mock.calls[llamada][0] as T;
}
