import { registerAs } from '@nestjs/config';

export default registerAs('auth', () => ({
  jwtSecret: process.env.JWT_SECRET,
  // Minutos sin actividad antes de cerrar la sesión, en segundos (por defecto
  // 2 horas, como el sistema anterior). Cada petición con sesión renueva el plazo.
  jwtExpiresInSeconds: parseInt(
    process.env.JWT_EXPIRES_IN_SECONDS ?? '7200',
    10,
  ),
}));
