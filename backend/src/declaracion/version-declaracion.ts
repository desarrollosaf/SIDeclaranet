export type VersionDeclaracion = 'completa' | 'reducida';

// Única fuente de verdad de la versión de la declaración. El nivel sale de
// declaraciones.nivel_cargo y, si es nulo, de servidores_publicos.nivel_cargo.
// Regla PROVISIONAL (la del PDF viejo), pendiente de confirmar con el área:
// completa si el nivel está entre 26 y 43 o es 46 o mayor; reducida en otro caso o sin nivel.
export function versionDeclaracion(
  nivelCargo: string | number | null | undefined,
): VersionDeclaracion {
  const nivel =
    typeof nivelCargo === 'number'
      ? Math.trunc(nivelCargo)
      : parseInt(String(nivelCargo ?? ''), 10);
  if (Number.isNaN(nivel)) return 'reducida';
  return (nivel >= 26 && nivel <= 43) || nivel >= 46 ? 'completa' : 'reducida';
}
