import { Transform } from 'class-transformer';

// Texto libre: sin espacios sobrantes y en MAYÚSCULAS; vacío cuenta como ausente (null).
export const TextoMayusculas = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() || null : value,
  );

// Texto que no se pasa a mayúsculas (correos, teléfonos, códigos): solo trim; vacío = null.
export const TextoLimpio = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || null : value,
  );

// Correos en minúsculas y sin espacios sobrantes.
export const Correo = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() || null : value,
  );
