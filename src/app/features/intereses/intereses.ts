import { Component, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AgGridAngular } from 'ag-grid-angular';
import { ColDef, GridApi, GridReadyEvent } from 'ag-grid-community';
import { DeclaracionesService } from '../../core/services/declaraciones.service';
import { DeclaracionIntereses, InteresesService } from '../../core/services/intereses.service';
import { ToastService } from '../../core/services/toast.service';
import { AccionFila, columnaAcciones } from '../../shared/acciones/acciones-celda';
import {
  AG_GRID_COLUMNA_BASE,
  AG_GRID_LOCALE,
  declaranetGridTheme,
} from '../../shared/ag-grid/ag-grid-setup';
import { CeldaEstatus } from '../../shared/ag-grid/celda-estatus';
import { EstadoVisual } from '../../shared/ag-grid/estado-celda';
import { ListaTarjetas } from '../../shared/ag-grid/lista-tarjetas';
import { Ayuda } from '../../shared/ayuda/ayuda';
import { BarraAcciones } from '../../shared/barra/barra-acciones';
import { ConfirmacionService } from '../../shared/confirmacion/confirmacion.service';
import { EstadoError, EstadoVacio } from '../../shared/estado/estado';
import { TablaSkeleton } from '../../shared/estado/tabla-skeleton';
import { Icono } from '../../shared/icono/icono';
import { esMovil } from '../../shared/tabla/tabla';
import { abrirPdf } from '../../shared/utils/descarga';
import { formatearFecha } from '../../shared/utils/fecha';

/** Folio de intereses a 10 dígitos, como el PDF; «—» si no tiene. */
export function textoFolio(d: DeclaracionIntereses): string {
  return d.folio === null ? '—' : String(d.folio).padStart(10, '0');
}

/** Verde si ya se envió, ámbar si sigue pendiente. */
export function estatusIntereses(d: DeclaracionIntereses): EstadoVisual {
  return { texto: d.estatus.toLocaleUpperCase('es-MX'), tono: d.fechaEnvio ? 'ok' : 'aviso' };
}

/** «Declaración de intereses» (tipo 5): la lista y el inicio de una nueva. */
@Component({
  selector: 'app-intereses',
  standalone: true,
  imports: [
    TablaSkeleton,
    AgGridAngular,
    Ayuda,
    BarraAcciones,
    EstadoError,
    EstadoVacio,
    Icono,
    ListaTarjetas,
  ],
  templateUrl: './intereses.html',
  styleUrl: '../home/home.scss',
})
export class Intereses {
  private readonly intereses = inject(InteresesService);
  private readonly declaraciones = inject(DeclaracionesService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private api: GridApi<DeclaracionIntereses> | null = null;

  protected readonly filas = signal<DeclaracionIntereses[]>([]);
  protected readonly cargando = signal(true);
  protected readonly yaCargo = signal(false);
  protected readonly conError = signal(false);
  protected readonly abriendo = signal<number | null>(null);
  protected readonly esMovil = esMovil();

  protected readonly gridTheme = declaranetGridTheme;
  protected readonly localeText = AG_GRID_LOCALE;
  protected readonly columnaBase = AG_GRID_COLUMNA_BASE;
  protected readonly obtenerIdFila = (p: { data: DeclaracionIntereses }) => String(p.data.id);

  protected readonly acciones: AccionFila<DeclaracionIntereses>[] = [
    {
      etiqueta: 'Ir',
      icono: 'siguiente',
      ejecutar: (d) => this.continuar(d.id),
      visible: (d) => d.editable,
    },
    {
      etiqueta: 'Ver PDF',
      icono: 'documento',
      ejecutar: (d) => this.verPdf(d),
      visible: (d) => !d.editable && this.abriendo() === null,
    },
  ];

  protected readonly idTarjeta = (d: DeclaracionIntereses) => d.id;
  protected readonly tituloTarjeta = (d: DeclaracionIntereses) => `FOLIO ${textoFolio(d)}`;
  protected readonly subtituloTarjeta = (d: DeclaracionIntereses) =>
    formatearFecha(d.fechaDeclaracion);
  protected readonly estatusTarjeta = estatusIntereses;
  protected readonly inicialesTarjeta = () => 'DI';

  protected readonly columnas: ColDef<DeclaracionIntereses>[] = [
    {
      colId: 'folio',
      headerName: 'Folio',
      minWidth: 140,
      flex: 1.2,
      sortable: false,
      valueGetter: (p) => (p.data ? textoFolio(p.data) : ''),
    },
    {
      colId: 'fechaDeclaracion',
      headerName: 'Fecha de registro',
      minWidth: 140,
      flex: 1.2,
      sortable: false,
      valueGetter: (p) => formatearFecha(p.data?.fechaDeclaracion),
    },
    {
      colId: 'estatus',
      headerName: 'Estado de la declaración',
      cellClass: 'celda-centrada',
      minWidth: 190,
      flex: 1.4,
      sortable: false,
      cellRenderer: CeldaEstatus,
      cellRendererParams: { estatus: estatusIntereses },
    },
    columnaAcciones(this.acciones, { directo: true }),
  ];

  constructor() {
    effect(() => {
      this.abriendo();
      this.api?.refreshCells({ force: true });
    });
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.conError.set(false);
    this.intereses.listar().subscribe({
      next: (filas) => {
        this.filas.set(filas);
        this.cargando.set(false);
        this.yaCargo.set(true);
      },
      error: (err: unknown) => {
        this.cargando.set(false);
        this.conError.set(true);
        this.toast.errorHttp(err, 'No se pudieron consultar tus declaraciones de intereses.');
      },
    });
  }

  /** Confirma e inicia una declaración de intereses; al crearla abre su captura. */
  protected async nueva(): Promise<void> {
    let creadaId: number | null = null;
    try {
      const confirmado = await this.confirmacion.confirmar({
        titulo: 'Nueva declaración de intereses',
        mensaje: 'Se iniciará una declaración de intereses con los datos de tu última declaración.',
        textoConfirmar: 'Iniciar',
        textoProcesando: 'Iniciando…',
        alConfirmar: () =>
          new Promise((resolver, rechazar) =>
            this.intereses.iniciar().subscribe({
              next: (r) => {
                creadaId = r.id;
                resolver(r);
              },
              error: rechazar,
            }),
          ),
      });
      if (confirmado && creadaId !== null) this.continuar(creadaId);
    } catch (err) {
      this.toast.errorHttp(err, 'No se pudo iniciar la declaración de intereses.');
    }
  }

  protected continuar(id: number): void {
    void this.router.navigate(['/declaraciones', id]);
  }

  protected verPdf(d: DeclaracionIntereses): void {
    if (this.abriendo() !== null) return;
    this.abriendo.set(d.id);
    this.declaraciones.pdf(d.id).subscribe({
      next: (blob) => {
        this.abriendo.set(null);
        abrirPdf(blob);
      },
      error: (err: unknown) => {
        this.abriendo.set(null);
        this.toast.errorHttp(err, 'No se pudo obtener el PDF de la declaración.');
      },
    });
  }

  protected alIniciarGrid(evento: GridReadyEvent<DeclaracionIntereses>): void {
    this.api = evento.api;
  }
}
