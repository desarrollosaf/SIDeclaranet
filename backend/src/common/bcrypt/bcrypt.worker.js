// Worker en CommonJS (no TypeScript): hace bcrypt.hash/compare fuera del
// hilo principal para que una carga alta de inicios de sesión no bloquee
// el event loop del servidor.
const { parentPort } = require('node:worker_threads');
const bcrypt = require('bcryptjs');

parentPort.on('message', (mensaje) => {
  const { id, op, password, valor } = mensaje;
  try {
    let resultado;
    if (op === 'hash') {
      // valor = costo de bcrypt.
      resultado = bcrypt.hashSync(password, valor);
    } else if (op === 'compare') {
      // valor = hash contra el que se compara.
      resultado = bcrypt.compareSync(password, valor);
    } else {
      throw new Error(`Operación de bcrypt no reconocida: ${String(op)}`);
    }
    parentPort.postMessage({ id, resultado });
  } catch (error) {
    parentPort.postMessage({ id, error: String(error) });
  }
});
