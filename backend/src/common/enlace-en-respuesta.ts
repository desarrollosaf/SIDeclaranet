/**
 * Si la respuesta puede incluir el enlace que va en el correo (solo para probar). Da acceso a
 * la declaración o a la cuenta de otra persona, así que está apagado salvo que se pida con
 * ENLACE_EN_RESPUESTA=true, y nunca se enciende en producción.
 */
export function enlaceEnRespuesta(): boolean {
  return (
    process.env.ENLACE_EN_RESPUESTA === 'true' &&
    process.env.NODE_ENV !== 'production'
  );
}
