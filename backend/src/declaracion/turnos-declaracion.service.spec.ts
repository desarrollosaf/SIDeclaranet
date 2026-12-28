import { TurnosDeclaracionService } from './turnos-declaracion.service';

describe('TurnosDeclaracionService', () => {
  it('encadena por declaración y un fallo no detiene a la siguiente', async () => {
    const turnos = new TurnosDeclaracionService();
    const orden: string[] = [];
    let soltar!: () => void;
    const espera = new Promise<void>((r) => (soltar = r));
    const primera = turnos.enTurno(1, async () => {
      await espera;
      orden.push('a');
      throw new Error('falló');
    });
    const segunda = turnos.enTurno(1, () => Promise.resolve(orden.push('b')));
    await turnos.enTurno(2, () => Promise.resolve(orden.push('otra')));
    soltar();
    await expect(primera).rejects.toThrow('falló');
    await segunda;
    expect(orden).toEqual(['otra', 'a', 'b']);
    await new Promise((r) => setImmediate(r));
    expect(turnos['colas'].size).toBe(0);
  });

  it('unaVez comparte la promesa y libera la clave al terminar', async () => {
    const turnos = new TurnosDeclaracionService();
    const tarea = jest.fn().mockResolvedValue(1);
    const a = turnos.unaVez('k', tarea);
    expect(turnos.unaVez('k', tarea)).toBe(a);
    await a;
    await turnos.unaVez('k', tarea);
    expect(tarea).toHaveBeenCalledTimes(2);
  });
});
