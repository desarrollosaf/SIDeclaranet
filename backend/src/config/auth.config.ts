import { registerAs } from '@nestjs/config';

// Vacía: la cookie de sesión es Secure solo en producción.
function cookieSegura(): boolean {
  const valor = process.env.COOKIE_SEGURA?.trim().toLowerCase();
  if (valor === 'true') return true;
  if (valor === 'false') return false;
  return process.env.NODE_ENV === 'production';
}

export default registerAs('auth', () => ({
  jwtSecret: process.env.JWT_SECRET,
  // Minutos sin actividad antes de cerrar la sesión, en segundos (por defecto
  // 2 horas, como el sistema anterior). Cada petición con sesión renueva el plazo.
  jwtExpiresInSeconds: parseInt(
    process.env.JWT_EXPIRES_IN_SECONDS ?? '7200',
    10,
  ),
  cookieSegura: cookieSegura(),
}));
