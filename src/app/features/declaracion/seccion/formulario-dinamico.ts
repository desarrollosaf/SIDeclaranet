import { DestroyRef, computed, signal } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { Observable, Subscription, distinctUntilChanged } from 'rxjs';
import { OpcionCatalogo, RegistroSeccion } from '../../../core/services/secciones.service';
import { CampoSeccion, ConfigSeccion, todosLosCampos } from '../secciones';
import { crearGrupo, sincronizarVisibilidad, valoresParaEnviar } from './formulario-seccion';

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
  readonly dependientes = signal<Record<string, OpcionCatalogo[]>>({});

  /** Todos los campos (sueltos y de grupos, con la visibilidad del grupo ya sumada). */
  readonly campos = computed(() => {
    const config = this.ctx.config();
    return config ? todosLosCampos(config) : [];
  });

  /** Bloques con solo los campos visibles; un grupo sin campos visibles no aparece. */
  readonly bloques = computed<BloqueCampos[]>(() => {
    const config = this.ctx.config();
    const ocultos = this.ocultos();
    if (!config) return [];
    const bloques: BloqueCampos[] = [];
    const agregar = (titulo: string | undefined, campos: CampoSeccion[]) => {
      const visibles = campos.filter((c) => !ocultos.has(c.nombre));
      if (visibles.length) bloques.push({ titulo, campos: visibles });
    };
    agregar(undefined, config.campos);
    for (const grupo of config.grupos ?? []) agregar(grupo.titulo, grupo.campos);
    return bloques;
  });

  private rellenando = false;
  private suscripciones: Subscription[] = [];

  constructor(
    private readonly ctx: ContextoFormulario,
    destroyRef: DestroyRef,
  ) {
    destroyRef.onDestroy(() => this.cancelar());
  }

  private cancelar(): void {
    this.suscripciones.forEach((s) => s.unsubscribe());
    this.suscripciones = [];
  }

  /** Construye el formulario de la config actual (opcionalmente relleno con un registro). */
  preparar(registro?: RegistroSeccion | null): void {
    this.cancelar();
    const campos = this.campos();
    const grupo = crearGrupo(campos);
    this.form.set(grupo);
    this.dependientes.set({});
    this.enlazarDependientes(grupo, campos);
    if (registro) this.rellenar(registro);
    this.sincronizar();
    this.suscripciones.push(grupo.valueChanges.subscribe(() => this.sincronizar()));
    if (this.ctx.soloLectura()) grupo.disable({ emitEvent: false });
  }

  sincronizar(): void {
    this.ocultos.set(
      sincronizarVisibilidad(
        this.form(),
        this.campos(),
        this.ctx.tipoMovimientoId(),
        this.ctx.soloLectura(),
      ),
    );
  }

  /** Rellena con un registro sin limpiar los selects dependientes. */
  rellenar(registro: RegistroSeccion): void {
    const grupo = this.form();
    this.rellenando = true;
    grupo.patchValue(registro);
    this.rellenando = false;
    for (const campo of this.campos().filter((c) => c.dependiente)) {
      const padre = grupo.controls[campo.dependiente!.campo]?.value;
      if (padre) this.cargarOpciones(campo, Number(padre));
    }
  }

  /** Deja el formulario vacío (alta de un registro nuevo). */
  vaciar(): void {
    this.form().reset();
    this.dependientes.set({});
    this.sincronizar();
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
          hijo.setValue(null);
          this.dependientes.update((o) => ({ ...o, [campo.nombre]: [] }));
          if (valor) this.cargarOpciones(campo, Number(valor));
        }),
      );
    }
  }

  private cargarOpciones(campo: CampoSeccion, padreId: number): void {
    this.ctx.opcionesDe(campo.dependiente!.catalogo, padreId).subscribe({
      next: (opciones) => this.dependientes.update((o) => ({ ...o, [campo.nombre]: opciones })),
      error: () => this.ctx.alFallarOpciones(),
    });
  }
}
