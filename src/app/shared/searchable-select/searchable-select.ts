import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface OpcionSelect {
  id: number | string;
  nombre: string;
}

/** Con tantas opciones o menos no se ofrece búsqueda: el campo solo abre la lista. */
export const MAX_OPCIONES_SIN_BUSCADOR = 8;

let siguienteId = 0;

/** Quita acentos y pasa a minúsculas para comparar sin distinguir. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Select con buscador, usable con formControlName / formControl. `null` es «sin selección». */
@Component({
  selector: 'app-searchable-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './searchable-select.html',
  styleUrl: './searchable-select.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SearchableSelect),
      multi: true,
    },
  ],
})
export class SearchableSelect implements ControlValueAccessor {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly opciones = input<OpcionSelect[]>([]);
  readonly placeholder = input('Seleccione una opción');
  readonly invalid = input(false);
  /** Id del campo de texto, para que `<label for>` funcione. */
  readonly inputId = input<string | null>(null);
  /** Deshabilitado desde la plantilla (se suma al estado del control). */
  readonly deshabilitado = input(false);
  /** Muestra el valor en mayúsculas como los demás campos. */
  readonly mayusculas = input(true);

  protected readonly valor = signal<number | string | null>(null);
  protected readonly bloqueadoPorControl = signal(false);
  protected readonly abierto = signal(false);
  protected readonly consulta = signal('');
  protected readonly activo = signal(0);

  protected readonly idBase = `ss-${siguienteId++}`;
  protected readonly idLista = `${this.idBase}-lista`;

  protected readonly bloqueado = computed(() => this.deshabilitado() || this.bloqueadoPorControl());
  protected readonly soloLectura = computed(
    () => this.opciones().length <= MAX_OPCIONES_SIN_BUSCADOR,
  );

  protected readonly etiqueta = computed(() => {
    const v = this.valor();
    if (v === null) return '';
    return this.opciones().find((o) => String(o.id) === String(v))?.nombre ?? '';
  });

  protected readonly texto = computed(() =>
    this.abierto() && !this.soloLectura() ? this.consulta() : this.etiqueta(),
  );

  protected readonly resultados = computed(() => {
    const todas = this.opciones();
    if (this.soloLectura()) return todas;
    const termino = normalizar(this.consulta().trim());
    return termino ? todas.filter((o) => normalizar(o.nombre).includes(termino)) : todas;
  });

  protected readonly idActivo = computed(() =>
    this.abierto() && this.resultados().length > 0 ? this.idOpcion(this.activo()) : null,
  );

  private onChange: (valor: number | string | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    effect(() => {
      if (!this.abierto()) return;
      const indice = this.activo();
      this.resultados();
      queueMicrotask(() => {
        const el = this.host.nativeElement.querySelector(`#${this.idOpcion(indice)}`);
        (el as HTMLElement | null)?.scrollIntoView?.({ block: 'nearest' });
      });
    });
  }

  writeValue(valor: number | string | null | undefined): void {
    this.valor.set(valor ?? null);
  }

  registerOnChange(fn: (valor: number | string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(deshabilitado: boolean): void {
    this.bloqueadoPorControl.set(deshabilitado);
    if (deshabilitado) this.abierto.set(false);
  }

  protected idOpcion(indice: number): string {
    return `${this.idBase}-op-${indice}`;
  }

  protected esSeleccionada(opcion: OpcionSelect): boolean {
    const v = this.valor();
    return v !== null && String(opcion.id) === String(v);
  }

  protected abrir(): void {
    if (this.bloqueado() || this.abierto()) return;
    this.consulta.set('');
    const v = this.valor();
    const indice = v === null ? -1 : this.opciones().findIndex((o) => String(o.id) === String(v));
    this.activo.set(Math.max(indice, 0));
    this.abierto.set(true);
  }

  protected cerrar(): void {
    const estabaAbierto = this.abierto();
    this.abierto.set(false);
    this.consulta.set('');
    if (estabaAbierto) this.onTouched();
  }

  protected alHacerClic(): void {
    if (this.abierto() && this.soloLectura()) this.cerrar();
    else this.abrir();
  }

  protected alEscribir(evento: Event): void {
    if (this.soloLectura()) return;
    this.consulta.set((evento.target as HTMLInputElement).value);
    this.activo.set(0);
    if (!this.abierto()) this.abierto.set(true);
  }

  protected alPerderFoco(): void {
    this.cerrar();
    this.onTouched();
  }

  protected seleccionar(opcion: OpcionSelect): void {
    this.valor.set(opcion.id);
    this.onChange(opcion.id);
    this.cerrar();
  }

  protected alPresionar(evento: KeyboardEvent): void {
    if (this.bloqueado()) return;
    const total = this.resultados().length;
    switch (evento.key) {
      case 'ArrowDown':
        evento.preventDefault();
        if (!this.abierto()) this.abrir();
        else if (total) this.activo.set((this.activo() + 1) % total);
        break;
      case 'ArrowUp':
        evento.preventDefault();
        if (!this.abierto()) this.abrir();
        else if (total) this.activo.set((this.activo() - 1 + total) % total);
        break;
      case 'Enter':
        evento.preventDefault();
        if (!this.abierto()) this.abrir();
        else if (total) this.seleccionar(this.resultados()[this.activo()]);
        break;
      case ' ':
        if (this.soloLectura()) {
          evento.preventDefault();
          if (!this.abierto()) this.abrir();
          else if (total) this.seleccionar(this.resultados()[this.activo()]);
        }
        break;
      case 'Escape':
        if (this.abierto()) {
          evento.preventDefault();
          evento.stopPropagation();
          this.cerrar();
        }
        break;
      case 'Tab':
        this.cerrar();
        break;
    }
  }
}
