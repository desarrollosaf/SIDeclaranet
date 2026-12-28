import { registerAs } from '@nestjs/config';

// Vacía: la cookie de sesión es Secure solo en producción.
function cookieSegura(): boolean {
  const valor = process.env.COOKIE_SEGURA?.trim().toLowerCase();
  if (valor === 'true') return true;
  if (valor === 'false') return false;
  return process.env.NODE_ENV === 'production';
}

const LARGO_MINIMO_LLAVE = 32;

// En producción no se arranca con una llave corta: con ella se podrían falsificar sesiones.
function jwtSecret(): string | undefined {
  const llave = process.env.JWT_SECRET;
  if (
    process.env.NODE_ENV === 'production' &&
    (llave ?? '').trim().length < LARGO_MINIMO_LLAVE
  ) {
    throw new Error(
      `JWT_SECRET debe tener al menos ${LARGO_MINIMO_LLAVE} caracteres. Genera una con: openssl rand -base64 48`,
    );
  }
  return llave;
}

export default registerAs('auth', () => ({
  jwtSecret: jwtSecret(),
  // Minutos sin actividad antes de cerrar la sesión, en segundos (por defecto
  // 2 horas, como el sistema anterior). Cada petición con sesión renueva el plazo.
  jwtExpiresInSeconds: parseInt(
    process.env.JWT_EXPIRES_IN_SECONDS ?? '7200',
    10,
  ),
  cookieSegura: cookieSegura(),
}));
