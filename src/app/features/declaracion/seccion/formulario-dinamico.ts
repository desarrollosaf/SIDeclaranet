import { DestroyRef, computed, signal } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { Observable, Subscription, distinctUntilChanged } from 'rxjs';
import { OpcionCatalogo, RegistroSeccion } from '../../../core/services/secciones.service';
import {
  CampoSeccion,
  ConfigSeccion,
  esPrivado,
  etiquetaDeCampo,
  todosLosCampos,
} from '../secciones';
import { crearGrupo, sincronizarVisibilidad, valoresParaEnviar } from './formulario-seccion';
import { formatearMonto, formatearPesos } from '../../../shared/solo-numeros/solo-numeros';

/** Conjunto de campos visibles que se pintan juntos (con encabezado opcional). */
export interface BloqueCampos {
  titulo?: string;
  campos: CampoSeccion[];
}

export interface ContextoFormulario {
  config: () => ConfigSeccion | null;
  tipoMovimientoId: () => number | null;
  soloLectura: () => boolean;
  /** Opciones de un catálogo dependiente (GET /catalogos/:catalogo?padre=). */
  opcionesDe: (catalogo: string, padreId: number) => Observable<OpcionCatalogo[]>;
  alFallarOpciones: () => void;
}

/**
 * Estado de un formulario dirigido por configuración: FormGroup, campos ocultos (visibleSi, tipos),
 * selects dependientes y calculados. Lo usan la sección, las sublistas y el modal de baja.
 */
export class FormularioDinamico {
  readonly form = signal<FormGroup>(new FormGroup({}));
  readonly ocultos = signal<ReadonlySet<string>>(new Set());
  /** Campos resaltados como no públicos según el valor actual (privadoSi). */
  readonly privados = signal<ReadonlySet<string>>(new Set());
  readonly dependientes = signal<Record<string, OpcionCatalogo[]>>({});
  /** Valores actuales del formulario (se actualiza con cada cambio) para lo que depende de ellos. */
  readonly valoresActuales = signal<Record<string, unknown>>({});

  /** Todos los campos (sueltos y de grupos, con la visibilidad del grupo ya sumada). */
  readonly campos = computed(() => {
    const config = this.ctx.config();
    return config ? todosLosCampos(config) : [];
  });

  /** Bloques con solo los campos visibles; un grupo sin campos visibles no aparece. */
  readonly bloques = computed<BloqueCampos[]>(() => {
    const config = this.ctx.config();
    const ocultos = this.ocultos();
    const privados = this.privados();
    const tipo = this.ctx.tipoMovimientoId();
    if (!config) return [];
    const bloques: BloqueCampos[] = [];
    const agregar = (titulo: string | undefined, campos: CampoSeccion[]) => {
      // Se resuelven aquí la etiqueta por tipo de movimiento y el resaltado de privados.
      const visibles = campos
        .filter((c) => !ocultos.has(c.nombre))
        .map((c) => ({
          ...c,
          etiqueta: etiquetaDeCampo(c, tipo),
          privado: c.privado || privados.has(c.nombre),
        }));
      if (visibles.length) bloques.push({ titulo, campos: visibles });
    };
    agregar(undefined, config.campos);
    for (const grupo of config.grupos ?? []) agregar(grupo.titulo, grupo.campos);
    return bloques;
  });

  private readonly conPendientes = signal(false);
  /** El registro abierto traía datos por corregir y todavía no quedan bien. */
  readonly porCorregir = computed(() => {
    this.valoresActuales(); // la validez del formulario no es una señal
    return this.conPendientes() && this.form().invalid;
  });

  private rellenando = false;
  private suscripciones: Subscription[] = [];
  /** Petición de opciones en curso de cada campo hijo. */
  private readonly pidiendo = new Map<string, Subscription>();

  constructor(
    private readonly ctx: ContextoFormulario,
    destroyRef: DestroyRef,
  ) {
    destroyRef.onDestroy(() => this.cancelar());
  }

  private cancelar(): void {
    this.suscripciones.forEach((s) => s.unsubscribe());
    this.suscripciones = [];
    this.cancelarOpciones();
  }

  /** Una respuesta atrasada no debe pisar las opciones del padre actual. */
  private cancelarOpciones(campo?: string): void {
    for (const nombre of campo === undefined ? [...this.pidiendo.keys()] : [campo]) {
      this.pidiendo.get(nombre)?.unsubscribe();
      this.pidiendo.delete(nombre);
    }
  }

  /** Construye el formulario de la config actual (opcionalmente relleno con un registro). */
  preparar(registro?: RegistroSeccion | null): void {
    this.cancelar();
    this.conPendientes.set(false);
    const campos = this.campos();
    const grupo = crearGrupo(campos);
    this.form.set(grupo);
    this.dependientes.set({});
    this.enlazarDependientes(grupo, campos);
    if (registro) this.rellenar(registro);
    else this.ponerIniciales(grupo, campos);
    this.sincronizar();
    this.suscripciones.push(grupo.valueChanges.subscribe(() => this.sincronizar()));
    if (this.ctx.soloLectura()) grupo.disable({ emitEvent: false });
  }

  sincronizar(): void {
    const grupo = this.form();
    this.ocultos.set(
      sincronizarVisibilidad(
        grupo,
        this.campos(),
        this.ctx.tipoMovimientoId(),
        this.ctx.soloLectura(),
      ),
    );
    // Se revalida por si cambió el campo del que depende; sin emitir (ni ciclos ni «dirty»).
    for (const campo of this.campos().filter((c) => c.patronSegun)) {
      grupo.controls[campo.nombre]?.updateValueAndValidity({ emitEvent: false });
    }
    const valores = grupo.getRawValue() as Record<string, unknown>;
    this.valoresActuales.set(valores);
    const config = this.ctx.config();
    if (!config) return;
    const nuevos = new Set(
      this.campos()
        .filter((c) => esPrivado(c, config, valores))
        .map((c) => c.nombre),
    );
    const previos = this.privados();
    if (nuevos.size !== previos.size || [...nuevos].some((n) => !previos.has(n))) {
      this.privados.set(nuevos);
    }
  }

  /** Rellena con un registro sin limpiar los selects dependientes. */
  rellenar(registro: RegistroSeccion): void {
    const grupo = this.form();
    this.rellenando = true;
    grupo.patchValue(registro);
    // Los montos se muestran con comas y centavos (`25,000.00`), como al capturarlos.
    for (const campo of this.campos().filter((c) => c.tipo === 'moneda')) {
      const control = grupo.controls[campo.nombre];
      const formato = campo.enteros ? formatearPesos : formatearMonto;
      if (control) control.setValue(formato(control.value) || null, { emitEvent: false });
    }
    this.rellenando = false;
    this.cancelarOpciones();
    for (const campo of this.campos().filter((c) => c.dependiente)) {
      const padre = grupo.controls[campo.dependiente!.campo]?.value;
      if (padre) this.cargarOpciones(campo, Number(padre));
    }
  }

  /**
   * Al abrir un registro guardado (p. ej. del sistema viejo): marca como tocados solo los campos
   * con error, para que se vean sin esperar a «Guardar». El formulario sigue sin cambios.
   */
  marcarPendientes(): boolean {
    if (this.ctx.soloLectura()) return false;
    const invalidos = Object.values(this.form().controls).filter((c) => c.invalid);
    invalidos.forEach((c) => c.markAsTouched());
    this.conPendientes.set(invalidos.length > 0);
    return invalidos.length > 0;
  }

  /** Deja el formulario vacío; en una alta (`alta`) pone los `valorInicial` de los campos. */
  vaciar(alta = false): void {
    const grupo = this.form();
    this.cancelarOpciones();
    grupo.reset();
    this.conPendientes.set(false);
    if (alta) this.ponerIniciales(grupo, this.campos());
    this.dependientes.set({});
    this.sincronizar();
  }

  /** Sin registro guardado, los campos con `valorInicial` arrancan con él (p. ej. un «No» por defecto). */
  private ponerIniciales(grupo: FormGroup, campos: CampoSeccion[]): void {
    for (const campo of campos) {
      if (campo.valorInicial !== undefined) {
        grupo.controls[campo.nombre]?.setValue(campo.valorInicial, { emitEvent: false });
      }
    }
  }

  /** Valores listos para enviar al servidor. */
  valores(): Record<string, unknown> {
    return valoresParaEnviar(this.form(), this.campos(), this.ocultos() as Set<string>);
  }

  // Recarga los selects dependientes al cambiar el campo padre y limpia su valor.
  private enlazarDependientes(grupo: FormGroup, campos: CampoSeccion[]): void {
    for (const campo of campos.filter((c) => c.dependiente)) {
      const padre = grupo.controls[campo.dependiente!.campo];
      const hijo = grupo.controls[campo.nombre];
      if (!padre || !hijo) continue;
      this.suscripciones.push(
        padre.valueChanges.pipe(distinctUntilChanged()).subscribe((valor) => {
          if (this.rellenando) return;
          this.cancelarOpciones(campo.nombre);
          hijo.setValue(null);
          this.dependientes.update((o) => ({ ...o, [campo.nombre]: [] }));
          if (valor) this.cargarOpciones(campo, Number(valor));
        }),
      );
    }
  }

  private cargarOpciones(campo: CampoSeccion, padreId: number): void {
    this.cancelarOpciones(campo.nombre);
    const peticion = this.ctx.opcionesDe(campo.dependiente!.catalogo, padreId).subscribe({
      next: (opciones) => this.dependientes.update((o) => ({ ...o, [campo.nombre]: opciones })),
      error: () => this.ctx.alFallarOpciones(),
    });
    this.pidiendo.set(campo.nombre, peticion);
  }
}
