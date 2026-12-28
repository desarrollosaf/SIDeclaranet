import { Turnos } from './turnos';

const tick = () => new Promise<void>((r) => setImmediate(r));

/** Tarea que no termina hasta que la prueba la libera. */
function tarea(nombre: string, inicios: string[]) {
  let liberar!: () => void;
  let fallar!: (e: Error) => void;
  const espera = new Promise<string>((ok, mal) => {
    liberar = () => ok(nombre);
    fallar = mal;
  });
  const fn = () => {
    inicios.push(nombre);
    return espera;
  };
  return { fn, liberar, fallar };
}

describe('Turnos', () => {
  it('nunca corre más de 2 a la vez y respeta el orden de llegada', async () => {
    const turnos = new Turnos();
    const inicios: string[] = [];
    const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((n) => tarea(n, inicios));
    const resultados = [a, b, c, d].map((t) => turnos.ejecutar(t.fn));
    await tick();
    expect(inicios).toEqual(['a', 'b']);
    b.liberar();
    await tick();
    expect(inicios).toEqual(['a', 'b', 'c']);
    // Una que llega después no se cuela delante de la que ya esperaba.
    const e = tarea('e', inicios);
    const ultima = turnos.ejecutar(e.fn);
    a.liberar();
    await tick();
    expect(inicios).toEqual(['a', 'b', 'c', 'd']);
    c.liberar();
    d.liberar();
    await tick();
    expect(inicios).toEqual(['a', 'b', 'c', 'd', 'e']);
    e.liberar();
    await expect(Promise.all([...resultados, ultima])).resolves.toEqual([
      'a',
      'b',
      'c',
      'd',
      'e',
    ]);
  });

  it('libera el turno aunque la tarea falle', async () => {
    const turnos = new Turnos();
    const inicios: string[] = [];
    const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((n) => tarea(n, inicios));
    const pa = turnos.ejecutar(a.fn);
    const pb = turnos.ejecutar(b.fn);
    const pc = turnos.ejecutar(c.fn);
    a.fallar(new Error('falla'));
    await expect(pa).rejects.toThrow('falla');
    await tick();
    expect(inicios).toEqual(['a', 'b', 'c']);
    b.liberar();
    c.liberar();
    await Promise.all([pb, pc]);
    // Ya sin fila, los lugares quedaron libres.
    const pd = turnos.ejecutar(d.fn);
    await tick();
    expect(inicios).toEqual(['a', 'b', 'c', 'd']);
    d.liberar();
    await pd;
  });
});
