import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RegistroSeccion } from '../../../core/services/secciones.service';
import { ChipEstatus } from '../../../shared/ag-grid/chip-estatus';
import { Icono } from '../../../shared/icono/icono';
import { ColumnaSeccion } from '../secciones';
import { TIPO_ALTA, TIPO_BAJA, estadoOperacion } from './tipos-operacion';

type Celda = (campo: string) => string;

/** Título de la ficha: la primera columna de la lista. */
export function tituloFicha(columnas: ColumnaSeccion[] | undefined, celda: Celda): string {
  const texto = columnas?.[0] ? celda(columnas[0].campo) : '';
  return texto && texto !== '—' ? texto : 'Registro sin nombre';
}

/** Subtítulo de la ficha: las demás columnas con dato, unidas con « · ». */
export function subtituloFicha(columnas: ColumnaSeccion[] | undefined, celda: Celda): string {
  return (columnas ?? [])
    .slice(1)
    .map((c) => celda(c.campo))
    .filter((t) => t && t !== '—')
    .join(' · ');
}

/** Registros como fichas: texto a la izquierda; chip de operación y acciones a la derecha. */
@Component({
  selector: 'app-fichas-registros',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChipEstatus, Icono],
  styleUrl: './fichas-registros.scss',
  template: `
    <ul class="fichas">
      @for (r of registros(); track r.id) {
        <li class="ficha">
          <div class="ficha__texto">
            <span class="ficha__titulo">{{ titulo()(r) }}</span>
            @if (subtitulo()(r); as sub) {
              <span class="ficha__subtitulo">{{ sub }}</span>
            }
          </div>
          <div class="ficha__acciones">
            @if (r.tipoOperacionId !== TIPO_ALTA) {
              <app-chip-estatus [texto]="tipo(r).texto" [tono]="tipo(r).tono" />
            }
            @if (!soloLectura() && r.tipoOperacionId !== TIPO_BAJA) {
              <button
                type="button"
                class="btn btn--outline btn--icono"
                aria-label="Editar"
                title="Editar"
                (click)="editar.emit(r)"
              >
                <app-icono nombre="editar" />
              </button>
              <button
                type="button"
                class="btn btn--outline btn--icono btn--icono-peligro"
                aria-label="Dar de baja"
                title="Dar de baja"
                (click)="baja.emit(r)"
              >
                <app-icono nombre="basura" />
              </button>
            }
          </div>
        </li>
      }
    </ul>
  `,
})
export class FichasRegistros {
  readonly registros = input.required<RegistroSeccion[]>();
  readonly titulo = input.required<(registro: RegistroSeccion) => string>();
  readonly subtitulo = input.required<(registro: RegistroSeccion) => string>();
  readonly soloLectura = input(false);
  readonly editar = output<RegistroSeccion>();
  readonly baja = output<RegistroSeccion>();

  protected readonly TIPO_ALTA = TIPO_ALTA;
  protected readonly TIPO_BAJA = TIPO_BAJA;
  protected readonly tipo = estadoOperacion;
}
