import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';

const WORKERS_DEFECTO = 2;
const WORKERS_MINIMO = 1;
const WORKERS_MAXIMO = 8;

interface PendienteBcrypt {
  worker: Worker;
  resolver: (valor: string | boolean) => void;
  rechazar: (error: unknown) => void;
}

// Entero de BCRYPT_WORKERS, acotado entre WORKERS_MINIMO y WORKERS_MAXIMO.
function numeroDeWorkers(): number {
  const valor = parseInt(process.env.BCRYPT_WORKERS ?? '', 10);
  const base = Number.isInteger(valor) && valor > 0 ? valor : WORKERS_DEFECTO;
  return Math.min(Math.max(base, WORKERS_MINIMO), WORKERS_MAXIMO);
}

/**
 * Hace bcrypt.hash/compare en un grupo de worker_threads (bcryptjs), para que una
 * inundación de inicios de sesión no bloquee el event loop del hilo principal.
 *
 * Los workers se crean de forma perezosa (hasta el primer hash/compare), así las
 * pruebas que no usan bcrypt no dejan hilos abiertos.
 */
@Injectable()
export class BcryptService implements OnModuleDestroy {
  private workers: Worker[] = [];
  private siguienteWorker = 0;
  private siguienteId = 0;
  private readonly pendientes = new Map<number, PendienteBcrypt>();

  hash(password: string, costo: number): Promise<string> {
    return this.enviar('hash', password, costo) as Promise<string>;
  }

  compare(password: string, hash: string): Promise<boolean> {
    return this.enviar('compare', password, hash) as Promise<boolean>;
  }

  private enviar(
    op: 'hash' | 'compare',
    password: string,
    valor: string | number,
  ): Promise<string | boolean> {
    this.asegurarWorkers();
    const id = this.siguienteId++;
    const worker = this.workers[this.siguienteWorker];
    this.siguienteWorker = (this.siguienteWorker + 1) % this.workers.length;
    return new Promise((resolver, rechazar) => {
      this.pendientes.set(id, { worker, resolver, rechazar });
      worker.postMessage({ id, op, password, valor });
    });
  }

  // Crea el grupo de workers la primera vez que se necesitan.
  private asegurarWorkers(): void {
    if (this.workers.length > 0) return;
    const ruta = join(__dirname, 'bcrypt.worker.js');
    this.workers = Array.from({ length: numeroDeWorkers() }, () => {
      const worker = new Worker(ruta);
      worker.unref();
      worker.on(
        'message',
        (respuesta: {
          id: number;
          resultado?: string | boolean;
          error?: string;
        }) => {
          const pendiente = this.pendientes.get(respuesta.id);
          if (!pendiente) return;
          this.pendientes.delete(respuesta.id);
          if (respuesta.error) pendiente.rechazar(new Error(respuesta.error));
          else pendiente.resolver(respuesta.resultado!);
        },
      );
      worker.on('error', (error) => this.rechazarPendientesDe(worker, error));
      worker.on('exit', () =>
        this.rechazarPendientesDe(
          worker,
          new Error('El worker de bcrypt terminó inesperadamente'),
        ),
      );
      return worker;
    });
  }

  // Al fallar o terminar un worker, rechaza solo las peticiones que le tocaban a él.
  private rechazarPendientesDe(worker: Worker, error: unknown): void {
    for (const [id, pendiente] of this.pendientes) {
      if (pendiente.worker !== worker) continue;
      pendiente.rechazar(error);
      this.pendientes.delete(id);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all(this.workers.map((worker) => worker.terminate()));
    this.workers = [];
  }
}
