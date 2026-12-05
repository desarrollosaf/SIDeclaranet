import { registerAs } from '@nestjs/config';

// Fecha (YYYY-MM-DD) desde la que se puede enviar una declaración de modificación y ver
// su PDF (en el sistema anterior estaba fija en el código: 2026-05-01). Vacía = sin límite.
export default registerAs('modificacion', () => ({
  fechaLimite: process.env.FECHA_LIMITE_MODIFICACION?.trim() || null,
}));
