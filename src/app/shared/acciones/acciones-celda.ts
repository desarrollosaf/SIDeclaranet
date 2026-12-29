import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ColDef, ICellRendererParams } from 'ag-grid-community';
import { Icono } from '../icono/icono';
import { AccionFila, MenuAcciones } from './menu-acciones';

export type { AccionFila } from './menu-acciones';

export interface AccionesCeldaParams<T> extends ICellRendererParams<T> {
  acciones: AccionFila<T>[];
  /** true: botones directos en la fila en lugar del menú ⋮. */
  directo?: boolean;
}

/** Columna «Acciones» fija a la derecha, con encabezado centrado, sin orden ni redimensión. */
export function columnaAcciones<T>(
  acciones: AccionFila<T>[],
  opciones: { directo?: boolean; ancho?: number } = {},
): ColDef<T> {
  return {
    colId: 'acciones',
    headerName: 'Acciones',
    width: opciones.ancho ?? (opciones.directo ? 150 : 96),
    pinned: 'right',
    sortable: false,
    filter: false,
    resizable: false,
    suppressMovable: true,
    headerClass: 'ag-center-aligned-header',
    cellRenderer: AccionesCelda,
    cellRendererParams: { acciones, directo: opciones.directo ?? false },
  };
}

/** Celda de ag-grid: botón ⋮ con el menú de acciones, o botones directos si `directo`. */
@Component({
  selector: 'app-acciones-celda',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuAcciones, Icono],
  template: `
    @if (directo()) {
      @for (a of visibles(); track a.etiqueta) {
        <button
          type="button"
          class="btn accion-directa"
          [class.btn--primary]="$first"
          [class.btn--outline]="!$first"
          (click)="a.ejecutar(fila()!)"
        >
          <span>{{ a.etiqueta }}</span>
          <app-icono [nombre]="a.icono" />
        </button>
      }
    } @else {
      <app-menu-acciones [acciones]="acciones()" [fila]="fila()" />
    }
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.35rem;
      height: 100%;
    }

    .accion-directa {
      height: 28px;
      padding: 0 0.8rem;
      font-size: 0.78rem;
      gap: 0.3rem;
    }
  `,
})
export class AccionesCelda<T = unknown> implements ICellRendererAngularComp {
  protected readonly acciones = signal<AccionFila<T>[]>([]);
  protected readonly fila = signal<T | undefined>(undefined);
  protected readonly directo = signal(false);
  protected readonly visibles = computed(() => {
    const fila = this.fila();
    return fila === undefined ? [] : this.acciones().filter((a) => a.visible?.(fila) ?? true);
  });

  agInit(params: AccionesCeldaParams<T>): void {
    this.refresh(params);
  }

  refresh(params: AccionesCeldaParams<T>): boolean {
    this.acciones.set(params.acciones);
    this.fila.set(params.data);
    this.directo.set(params.directo ?? false);
    return true;
  }
}
