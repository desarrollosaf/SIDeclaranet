/**
 * Fila de espera: deja correr a lo más `maximo` tareas a la vez; las demás esperan su turno en
 * orden de llegada. Se usa en la exportación PDN para que varias páginas grandes pedidas al
 * mismo tiempo no agoten la memoria.
 */
export class Turnos {
  private activos = 0;
  private readonly espera: (() => void)[] = [];

  constructor(private readonly maximo = 2) {}

  async ejecutar<T>(fn: () => Promise<T>): Promise<T> {
    if (this.activos < this.maximo) this.activos++;
    else await new Promise<void>((pasa) => this.espera.push(pasa));
    try {
      return await fn();
    } finally {
      // El lugar pasa directo al primero de la fila, así nadie se cuela.
      const siguiente = this.espera.shift();
      if (siguiente) siguiente();
      else this.activos--;
    }
  }
}
