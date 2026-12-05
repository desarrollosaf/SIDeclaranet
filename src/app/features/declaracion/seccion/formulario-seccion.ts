import { FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { sinEtiquetas } from '../../../shared/utils/validadores';
import { CampoSeccion } from '../secciones';

/** Campos que se capturan (los `fijo` solo se muestran). */
export function camposEditables(campos: CampoSeccion[]): CampoSeccion[] {
  return campos.filter((c) => !c.fijo);
}

/** Arma el FormGroup de una sección con los validadores de cada campo. */
export function crearGrupo(campos: CampoSeccion[]): FormGroup {
  const controles: Record<string, FormControl> = {};
  for (const campo of camposEditables(campos)) {
    const validadores: ValidatorFn[] = [];
    if (campo.requerido) validadores.push(Validators.required);
    if (campo.tipo === 'correo') validadores.push(Validators.email);
    if (campo.tipo === 'texto' || campo.tipo === 'textarea') validadores.push(sinEtiquetas);
    if (campo.maxLength && campo.tipo !== 'select') {
      validadores.push(Validators.maxLength(campo.maxLength));
    }
    if (campo.tipo === 'telefono' && !campo.patron)
      validadores.push(Validators.pattern(/^\d{10}$/));
    if (campo.patron) validadores.push(Validators.pattern(campo.patron));
    controles[campo.nombre] = new FormControl<unknown>(null, validadores);
  }
  return new FormGroup(controles);
}

/** Nombres de los campos que no aplican según el valor de otros campos y el tipo de movimiento. */
export function camposOcultos(
  campos: CampoSeccion[],
  valores: Record<string, unknown>,
  tipoMovimientoId: number | null,
): Set<string> {
  const ocultos = new Set<string>();
  const actuales = { ...valores };
  for (const campo of campos) {
    let oculto = false;
    if (campo.ocultoEnTipos && tipoMovimientoId !== null) {
      oculto = campo.ocultoEnTipos.includes(tipoMovimientoId);
    }
    if (!oculto && campo.visibleSi) {
      const padre = actuales[campo.visibleSi.campo];
      oculto = !campo.visibleSi.valores.some((v) => String(v) === String(padre ?? ''));
    }
    if (oculto) {
      ocultos.add(campo.nombre);
      actuales[campo.nombre] = null;
    }
  }
  return ocultos;
}

/**
 * Deshabilita y limpia los campos ocultos y vuelve a habilitar los que reaparecen
 * (como el JS del Declaranet anterior). Devuelve el conjunto de ocultos.
 */
export function sincronizarVisibilidad(
  grupo: FormGroup,
  campos: CampoSeccion[],
  tipoMovimientoId: number | null,
  soloLectura: boolean,
): Set<string> {
  const ocultos = camposOcultos(campos, grupo.getRawValue(), tipoMovimientoId);
  for (const campo of camposEditables(campos)) {
    const control = grupo.controls[campo.nombre];
    if (ocultos.has(campo.nombre)) {
      if (control.value !== null) control.reset(null, { emitEvent: false });
      control.disable({ emitEvent: false });
    } else if (!soloLectura && control.disabled) {
      control.enable({ emitEvent: false });
    }
  }
  return ocultos;
}

/** Valores a enviar: los ocultos y los vacíos van como null; el texto se recorta. */
export function valoresParaEnviar(
  grupo: FormGroup,
  campos: CampoSeccion[],
  ocultos: Set<string>,
): Record<string, unknown> {
  const crudo = grupo.getRawValue() as Record<string, unknown>;
  const salida: Record<string, unknown> = {};
  for (const campo of camposEditables(campos)) {
    let valor = ocultos.has(campo.nombre) ? null : crudo[campo.nombre];
    if (typeof valor === 'string') valor = valor.trim() === '' ? null : valor.trim();
    if (valor === '') valor = null;
    salida[campo.nombre] = valor;
  }
  return salida;
}
