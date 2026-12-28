import { registerAs } from '@nestjs/config';

// Token de la API para otros sistemas (servidores-publicos, SIMCG). Vacío = solo se apaga el token fijo.
export default registerAs('apiServicio', () => ({
  token: process.env.API_SERVICIO_TOKEN?.trim() ?? '',
}));
