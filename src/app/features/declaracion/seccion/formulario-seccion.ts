import {
  AbstractControl,
  FormControl,
  FormGroup,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import {
  MAX_PESOS,
  formatearMonto,
  formatearPesos,
} from '../../../shared/solo-numeros/solo-numeros';
import { sinEtiquetas } from '../../../shared/utils/validadores';
import { OpcionCatalogo, RegistroSeccion } from '../../../core/services/secciones.service';
import { CampoSeccion, condiciones, cumpleCondicion } from '../secciones';

const MONEDA = /^\d+(\.\d{1,2})?$/;

/**
 * Monto en pesos: vacío vale; si no, número ≥ 0 con hasta 2 decimales (las comas de miles se
 * ignoran). El campo ya no deja capturar otra cosa; esto solo protege valores pegados o viejos.
 */
export const monedaValida: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const v = c.value;
  if (v === null || v === undefined || v === '') return null;
  return MONEDA.test(String(v).trim().replace(/,/g, '')) ? null : { moneda: true };
};

/** Pesos enteros (con o sin comas de miles); vacío vale. */
export const pesosValidos: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const v = c.value;
  if (v === null || v === undefined || v === '') return null;
  const pesos = String(v).trim().replace(/,/g, '');
  if (!/^\d+$/.test(pesos)) return { moneda: true };
  return Number(pesos) <= MAX_PESOS
    ? null
    : { rango: `El monto máximo es ${formatearPesos(MAX_PESOS)}.` };
};

/** Entero dentro del rango que da `rango()` (se calcula al validar); vacío vale. */
export const rangoValido =
  (rango: NonNullable<CampoSeccion['rango']>): ValidatorFn =>
  (c: AbstractControl): ValidationErrors | null => {
    const v = c.value;
    if (v === null || v === undefined || v === '') return null;
    const { min, max, mensaje } = rango();
    const n = Number(String(v).trim());
    return Number.isInteger(n) && n >= min && n <= max ? null : { rango: mensaje };
  };

/** Patrón según el valor de otro campo del mismo formulario; vacío vale. */
export const patronSegunValido =
  (segun: NonNullable<CampoSeccion['patronSegun']>): ValidatorFn =>
  (c: AbstractControl): ValidationErrors | null => {
    const regla = segun.patrones[Number(c.parent?.get(segun.campo)?.value)];
    const v = c.value;
    if (!regla || v === null || v === undefined || v === '') return null;
    return regla.patron.test(String(v)) ? null : { patronSegun: regla.mensaje };
  };

/** Campos que tienen control en el formulario (los `fijo` y los encabezados no). */
export function camposConControl(campos: CampoSeccion[]): CampoSeccion[] {
  return campos.filter((c) => !c.fijo && c.tipo !== 'seccionTitulo');
}

/** Campos que se capturan y se envían (los calculados los recalcula el servidor). */
export function camposEditables(campos: CampoSeccion[]): CampoSeccion[] {
  return camposConControl(campos).filter((c) => c.tipo !== 'calculado');
}

/** Arma el FormGroup de una sección con los validadores de cada campo. */
export function crearGrupo(campos: CampoSeccion[]): FormGroup {
  const controles: Record<string, FormControl> = {};
  for (const campo of camposConControl(campos)) {
    if (campo.tipo === 'calculado') {
      controles[campo.nombre] = new FormControl<unknown>({ value: null, disabled: true });
      continue;
    }
    const validadores: ValidatorFn[] = [];
    if (campo.requerido) validadores.push(Validators.required);
    if (campo.tipo === 'correo') validadores.push(Validators.email);
    if (campo.tipo === 'texto' || campo.tipo === 'textarea') validadores.push(sinEtiquetas);
    if (campo.maxLength && campo.tipo !== 'select') {
      validadores.push(Validators.maxLength(campo.maxLength));
    }
    if (campo.tipo === 'telefono' && !campo.patron)
      validadores.push(Validators.pattern(/^\d{10}$/));
    if (campo.tipo === 'moneda') validadores.push(campo.enteros ? pesosValidos : monedaValida);
    if (campo.patron) validadores.push(Validators.pattern(campo.patron));
    if (campo.rango) validadores.push(rangoValido(campo.rango));
    if (campo.patronSegun) validadores.push(patronSegunValido(campo.patronSegun));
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
    if (tipoMovimientoId !== null) {
      if (campo.ocultoEnTipos?.includes(tipoMovimientoId)) oculto = true;
      if (campo.soloEnTipos && !campo.soloEnTipos.includes(tipoMovimientoId)) oculto = true;
    }
    // Todas las condiciones deben cumplirse.
    if (!oculto) {
      oculto = !condiciones(campo.visibleSi).every((cond) => cumpleCondicion(cond, actuales));
    }
    if (oculto) {
      ocultos.add(campo.nombre);
      actuales[campo.nombre] = null;
    }
  }
  return ocultos;
}

/** «SÍ» / «NO» se muestran como «Sí» / «No». */
export function textoOpcionRadio(nombre: string): string {
  return nombre.charAt(0).toUpperCase() + nombre.slice(1).toLowerCase();
}

/**
 * Campos con información capturada que quedarían ocultos (y se vaciarían) si el campo `nombre`
 * tomara `valor`. No cuenta los calculados ni los que solo conservan su valor inicial.
 */
export function camposConDatosQueSeBorrarian(
  grupo: FormGroup,
  campos: CampoSeccion[],
  tipoMovimientoId: number | null,
  nombre: string,
  valor: unknown,
): CampoSeccion[] {
  const crudo = grupo.getRawValue() as Record<string, unknown>;
  const antes = camposOcultos(campos, crudo, tipoMovimientoId);
  const despues = camposOcultos(campos, { ...crudo, [nombre]: valor }, tipoMovimientoId);
  return camposEditables(campos).filter((c) => {
    if (!despues.has(c.nombre) || antes.has(c.nombre)) return false;
    const v = crudo[c.nombre];
    if (v === null || v === undefined || (typeof v === 'string' && v.trim() === '')) return false;
    return c.valorInicial === undefined || String(v) !== String(c.valorInicial);
  });
}

/** Valor numérico de un monto/número del formulario (vacío o inválido = 0). */
function numero(valor: unknown): number {
  if (valor === null || valor === undefined || valor === '') return 0;
  const n = Number(String(valor).replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
}

/** Valores del formulario con los montos y calculados como número, para las fórmulas. */
function valoresNumericos(
  campos: CampoSeccion[],
  crudo: Record<string, unknown>,
): Record<string, unknown> {
  const salida = { ...crudo };
  for (const c of campos) {
    if (c.tipo === 'moneda' || c.tipo === 'numero' || c.tipo === 'calculado') {
      salida[c.nombre] = numero(crudo[c.nombre]);
    }
  }
  return salida;
}

/** Recalcula los campos `calculado` en orden (una fórmula puede usar a las anteriores). */
export function recalcularCalculados(
  grupo: FormGroup,
  campos: CampoSeccion[],
  ocultos: Set<string>,
): void {
  for (const campo of campos.filter((c) => c.tipo === 'calculado' && c.formula)) {
    const control = grupo.controls[campo.nombre];
    if (!control) continue;
    let valor: number | null = null;
    if (!ocultos.has(campo.nombre)) {
      const resultado = campo.formula!(
        valoresNumericos(campos, grupo.getRawValue() as Record<string, unknown>),
      );
      valor = Number.isFinite(resultado) ? Math.round(resultado * 100) / 100 : null;
    }
    // Los calculados son totales en pesos: se muestran como los montos (`25,000.00`).
    const texto =
      valor === null ? null : campo.enteros ? formatearPesos(valor) : formatearMonto(valor);
    if (control.value !== texto) control.setValue(texto, { emitEvent: false });
  }
}

/**
 * Deshabilita y limpia los campos ocultos y vuelve a habilitar los que reaparecen
 * (como el JS del Declaranet anterior); recalcula los campos calculados.
 * Devuelve el conjunto de ocultos.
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
  recalcularCalculados(grupo, campos, ocultos);
  return ocultos;
}

/** Valores a enviar: los ocultos y los vacíos van como null; el texto se recorta y los montos son número. */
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
    if (valor !== null && (campo.tipo === 'moneda' || campo.tipo === 'numero')) {
      valor = numero(valor);
    }
    salida[campo.nombre] = valor;
  }
  return salida;
}

/** Opciones de un select/radio: fijas, del catálogo dependiente cargado o del catálogo de la sección. */
export function opcionesDeCampo(
  campo: CampoSeccion,
  catalogos: Record<string, OpcionCatalogo[]> | undefined,
  dependientes: Record<string, OpcionCatalogo[]>,
): { id: number | string; nombre: string }[] {
  if (campo.opciones) return campo.opciones;
  if (campo.dependiente) return dependientes[campo.nombre] ?? [];
  return catalogos?.[campo.catalogo ?? campo.nombre] ?? [];
}

/** Texto de una celda de la lista: select y radio muestran el nombre de la opción. */
export function textoCelda(
  registro: RegistroSeccion,
  campo: CampoSeccion | undefined,
  nombre: string,
  catalogos: Record<string, OpcionCatalogo[]> | undefined,
  dependientes: Record<string, OpcionCatalogo[]>,
): string {
  const valor = registro[nombre];
  if (valor === null || valor === undefined || valor === '') return '—';
  if (campo && (campo.tipo === 'select' || campo.tipo === 'radio')) {
    return (
      opcionesDeCampo(campo, catalogos, dependientes).find((o) => String(o.id) === String(valor))
        ?.nombre ?? String(valor)
    );
  }
  return String(valor);
}
