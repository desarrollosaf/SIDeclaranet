import { registerAs } from '@nestjs/config';

// Token de la API para otros sistemas (servidores-publicos, SIMCG). Vacío = API apagada.
export default registerAs('apiServicio', () => ({
  token: process.env.API_SERVICIO_TOKEN?.trim() ?? '',
}));
