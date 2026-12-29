import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AgGridAngular } from 'ag-grid-angular';
import { ColDef, GridApi, GridReadyEvent } from 'ag-grid-community';
import { AuthService } from '../../core/services/auth.service';
import {
  DeclaracionResumen,
  DeclaracionesService,
} from '../../core/services/declaraciones.service';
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
import { BarraAcciones } from '../../shared/barra/barra-acciones';
import { EstadoError, EstadoVacio } from '../../shared/estado/estado';
import { TablaSkeleton } from '../../shared/estado/tabla-skeleton';
import { esMovil } from '../../shared/tabla/tabla';
import { abrirPdf } from '../../shared/utils/descarga';
import { formatearFecha } from '../../shared/utils/fecha';

/** Estado de la declaración como el sistema anterior: «OBLIGADO - INICIADA». */
export function estadoDeclaracion(d: DeclaracionResumen): string {
  return `${d.obligado ? 'OBLIGADO' : 'NO OBLIGADO'} - ${d.estatus}`.toLocaleUpperCase('es-MX');
}

/** Columna «Aclaraciones» como el sistema anterior. */
export function textoAclaracion(d: DeclaracionResumen): string {
  if (d.aclaracion === 'enviada') return 'ACLARACIÓN ENVIADA';
  if (d.aclaracion === 'disponible') return 'DISPONIBLE';
  return 'NO DISPONIBLE';
}

/** Aviso del sistema anterior para una modificación antes de la fecha límite. */
export function avisoPdf(d: DeclaracionResumen): string {
  return d.pdfDisponibleDesde
    ? `Podrá visualizar su declaración a partir del ${d.pdfDisponibleDesde}`
    : '';
}

/** Color del chip: verde si ya se envió, ámbar si sigue pendiente. */
export function estatusVisual(d: DeclaracionResumen): EstadoVisual {
  return { texto: estadoDeclaracion(d), tono: d.fechaEnvio ? 'ok' : 'aviso' };
}

/** Inicio: «Mis declaraciones» (pendientes y enviadas en los últimos 60 días). */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [TablaSkeleton, AgGridAngular, BarraAcciones, EstadoError, EstadoVacio, ListaTarjetas],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly declaraciones = inject(DeclaracionesService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private api: GridApi<DeclaracionResumen> | null = null;

  protected readonly user = inject(AuthService).currentUser;

  protected readonly filas = signal<DeclaracionResumen[]>([]);
  protected readonly cargando = signal(true);
  protected readonly yaCargo = signal(false);
  protected readonly conError = signal(false);
  /** Declaración cuyo PDF se está generando (tarda unos segundos). */
  protected readonly abriendo = signal<number | null>(null);
  protected readonly esMovil = esMovil();

  protected readonly gridTheme = declaranetGridTheme;
  protected readonly localeText = AG_GRID_LOCALE;
  protected readonly columnaBase = AG_GRID_COLUMNA_BASE;
  protected readonly obtenerIdFila = (p: { data: DeclaracionResumen }) => String(p.data.id);

  // Acciones de la fila: las mismas en el menú ⋮ del grid y en el de las tarjetas móviles.
  protected readonly acciones: AccionFila<DeclaracionResumen>[] = [
    {
      etiqueta: 'Ir',
      icono: 'siguiente',
      ejecutar: (d) => this.continuar(d),
      visible: (d) => d.editable,
    },
    {
      etiqueta: 'Ver PDF',
      icono: 'documento',
      ejecutar: (d) => this.verPdf(d),
      visible: (d) => d.estatusId === 3 && !d.pdfDisponibleDesde && this.abriendo() === null,
    },
    {
      etiqueta: 'Aclaraciones',
      icono: 'lista',
      ejecutar: (d) => this.aclaraciones(d),
      visible: (d) => d.aclaracion === 'disponible',
    },
  ];

  // Tarjetas móviles: las mismas filas que el grid.
  protected readonly idTarjeta = (d: DeclaracionResumen) => d.id;
  protected readonly tituloTarjeta = (d: DeclaracionResumen) =>
    d.tipoMovimiento.toLocaleUpperCase('es-MX');
  protected readonly subtituloTarjeta = (d: DeclaracionResumen) =>
    avisoPdf(d) || formatearFecha(d.fechaDeclaracion);
  protected readonly estatusTarjeta = estatusVisual;
  protected readonly inicialesTarjeta = (d: DeclaracionResumen) =>
    d.tipoMovimiento.slice(0, 2).toLocaleUpperCase('es-MX');

  // Con aclaraciones disponibles caben los dos botones: «Ver PDF» y «Aclaraciones».
  private readonly anchoAcciones = computed(() =>
    this.filas().some((d) => d.aclaracion === 'disponible') ? 258 : 150,
  );

  protected readonly columnas = computed<ColDef<DeclaracionResumen>[]>(() => [
    {
      colId: 'tipoMovimiento',
      headerName: 'Tipo de declaración',
      minWidth: 130,
      flex: 2,
      sortable: false,
      // Como el sistema anterior, los textos se muestran en mayúsculas.
      valueGetter: (p) => p.data?.tipoMovimiento.toLocaleUpperCase('es-MX') ?? '',
    },
    {
      colId: 'fechaDeclaracion',
      headerName: 'Fecha de registro',
      minWidth: 110,
      flex: 1.2,
      sortable: false,
      valueGetter: (p) => formatearFecha(p.data?.fechaDeclaracion),
    },
    {
      colId: 'estatus',
      headerName: 'Estado de la declaración',
      cellClass: 'celda-centrada',
      minWidth: 170,
      flex: 1.6,
      sortable: false,
      cellRenderer: CeldaEstatus,
      cellRendererParams: { estatus: estatusVisual },
    },
    {
      colId: 'avisoPdf',
      headerName: 'Observaciones',
      minWidth: 160,
      flex: 1.6,
      sortable: false,
      wrapText: true,
      autoHeight: true,
      valueGetter: (p) => (p.data ? avisoPdf(p.data) : ''),
    },
    {
      colId: 'aclaracion',
      headerName: 'Aclaraciones',
      cellClass: 'celda-centrada',
      headerClass: 'ag-center-aligned-header',
      minWidth: 150,
      flex: 1,
      sortable: false,
      valueGetter: (p) => (p.data ? textoAclaracion(p.data) : ''),
    },
    columnaAcciones(this.acciones, { directo: true, ancho: this.anchoAcciones() }),
  ]);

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
    this.declaraciones.misDeclaraciones().subscribe({
      next: (filas) => {
        this.filas.set(filas);
        this.cargando.set(false);
        this.yaCargo.set(true);
      },
      error: (err: unknown) => {
        this.cargando.set(false);
        this.conError.set(true);
        this.toast.errorHttp(err, 'No se pudieron consultar tus declaraciones.');
      },
    });
  }

  protected continuar(d: DeclaracionResumen): void {
    void this.router.navigate(['/declaraciones', d.id]);
  }

  protected aclaraciones(d: DeclaracionResumen): void {
    void this.router.navigate(['/declaraciones', d.id, 'aclaraciones']);
  }

  /** Pide el PDF al servidor y lo abre en otra pestaña. */
  protected verPdf(d: DeclaracionResumen): void {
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

  protected alIniciarGrid(evento: GridReadyEvent<DeclaracionResumen>): void {
    this.api = evento.api;
  }
}
