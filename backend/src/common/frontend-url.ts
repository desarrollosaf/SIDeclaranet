import type { ConfigService } from '@nestjs/config';

/** Dirección del front para los enlaces de los correos, sin / al final. */
export const frontendUrl = (config: ConfigService): string =>
  (config.get<string>('FRONTEND_URL') || 'http://localhost:4230').replace(
    /\/+$/,
    '',
  );
