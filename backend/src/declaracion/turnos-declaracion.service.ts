import { Injectable } from '@nestjs/common';

/**
 * Evita registros dobles por dos guardados a la vez. Va en memoria a propósito: hay un solo
 * contenedor de backend, y un GET_LOCK de MySQL retendría una conexión del pool (máximo 5)
 * mientras los manejadores piden otras.
 */
@Injectable()
export class TurnosDeclaracionService {
  private readonly colas = new Map<number, Promise<unknown>>();
  private readonly enCurso = new Map<string, Promise<unknown>>();

  /** Las escrituras de una misma declaración corren de una en una. */
  enTurno<T>(declaracionId: number, tarea: () => Promise<T>): Promise<T> {
    const anterior = this.colas.get(declaracionId) ?? Promise.resolve();
    const resultado = anterior.then(tarea);
    // La cola sigue aunque la tarea falle, y se quita al quedar vacía.
    const cola: Promise<void> = resultado
      .catch(() => undefined)
      .then(() => {
        if (this.colas.get(declaracionId) === cola) {
          this.colas.delete(declaracionId);
        }
      });
    this.colas.set(declaracionId, cola);
    return resultado;
  }

  /** Mientras corre una tarea con la misma clave, se devuelve su misma promesa. */
  unaVez<T>(clave: string, tarea: () => Promise<T>): Promise<T> {
    const actual = this.enCurso.get(clave) as Promise<T> | undefined;
    if (actual) return actual;
    const promesa = tarea().finally(() => this.enCurso.delete(clave));
    this.enCurso.set(clave, promesa);
    return promesa;
  }
}
