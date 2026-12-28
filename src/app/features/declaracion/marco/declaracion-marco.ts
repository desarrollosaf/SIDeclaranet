import {
  ChangeDetectionStrategy,
  DestroyRef,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter, map } from 'rxjs';
import { DeclaracionesService } from '../../../core/services/declaraciones.service';
import { SeccionMenu } from '../../../core/services/secciones.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  EncabezadoDeclaracionService,
  tipoCorto,
} from '../../../core/services/encabezado-declaracion.service';
import { Icono } from '../../../shared/icono/icono';
import { abrirPdf } from '../../../shared/utils/descarga';
import { DeclaracionEstado } from '../declaracion-estado';
import { paginarVista } from './paginar-vista';

const GRUPOS = [
  { clave: 'patrimonial', titulo: 'Declaración de situación patrimonial' },
  { clave: 'intereses', titulo: 'Declaración de intereses' },
] as const;

/** Marco de una declaración: encabezado, menú de secciones y la sección activa. */
@Component({
  selector: 'app-declaracion-marco',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icono],
  providers: [DeclaracionEstado],
  templateUrl: './declaracion-marco.html',
  styleUrl: './declaracion-marco.scss',
})
export class DeclaracionMarco {
  protected readonly estado = inject(DeclaracionEstado);
  private readonly declaraciones = inject(DeclaracionesService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });

  protected readonly id = computed(() => Number(this.params().get('id')));
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  /** En «Antes de comenzar» no se muestra el menú de secciones: solo la intro. */
  protected readonly enResumen = computed(() =>
    /^\/declaraciones\/\d+\/?(\?.*)?$/.test(this.url()),
  );
  protected readonly abriendoVista = signal(false);
  /** Área de la sección: en pantallas anchas tiene su propio scroll. */
  private readonly contenido = viewChild<ElementRef<HTMLElement>>('contenido');
  protected readonly puedeEnviar = computed(() => this.estado.resumen()?.editable === true);
  protected readonly hayAclaracion = computed(
    () => this.estado.resumen()?.aclaracion === 'disponible',
  );

  protected readonly grupos = computed(() =>
    GRUPOS.map((g) => {
      const secciones = this.estado.visibles().filter((s) => s.grupo === g.clave);
      const hechas = secciones.filter((s) => s.estado !== 'pendiente').length;
      const total = secciones.length;
      return {
        titulo: g.titulo,
        secciones,
        hechas,
        total,
        porcentaje: total ? Math.round((hechas / total) * 100) : 0,
        completo: total > 0 && hechas === total,
      };
    }).filter((g) => g.total > 0),
  );

  /** Como el encabezado del sistema viejo: el tipo 5 es solo de intereses. */
  protected readonly titulo = computed(() =>
    this.estado.resumen()?.tipoMovimientoId === 5
      ? 'Declaración de Intereses'
      : 'Declaración de Situación Patrimonial y de Intereses',
  );

  /** Clave de la sección abierta (null en «Antes de comenzar»). */
  protected readonly claveActual = computed(
    () => /^\/declaraciones\/\d+\/([^/?#]+)/.exec(this.url())?.[1] ?? null,
  );
  /** Grupos completos desplegados a mano; los incompletos siempre van abiertos. */
  private readonly abiertos = signal<ReadonlySet<string>>(new Set());

  /** Título del grupo que contiene la sección abierta: se despliega al entrar a ella. */
  protected readonly grupoActual = computed(() => {
    const clave = this.claveActual();
    return this.grupos().find((g) => g.secciones.some((s) => s.clave === clave))?.titulo ?? null;
  });

  /** Mientras falten secciones el grupo no se pliega: así siempre se ven las pendientes. */
  protected abierto(grupo: { titulo: string; completo: boolean }): boolean {
    return !grupo.completo || this.abiertos().has(grupo.titulo);
  }

  protected alternarGrupo(titulo: string): void {
    const siguiente = new Set(this.abiertos());
    if (siguiente.has(titulo)) siguiente.delete(titulo);
    else siguiente.add(titulo);
    this.abiertos.set(siguiente);
  }

  /** «Salir de la declaración» regresa a su lista: la de intereses (tipo 5) o Mis declaraciones. */
  protected readonly rutaSalir = computed(() =>
    this.estado.resumen()?.tipoMovimientoId === 5 ? '/intereses' : '/home',
  );

  private readonly encabezado = inject(EncabezadoDeclaracionService);

  constructor() {
    // El título, el tipo y el estado van en la barra superior mientras la declaración está abierta.
    effect(() => {
      const r = this.estado.resumen();
      const datos = r
        ? {
            titulo: this.titulo(),
            tipo: tipoCorto(r.tipoMovimientoId),
            estado: r.fechaEnvio ? '(Enviada)' : '(Pendiente de entrega)',
          }
        : null;
      untracked(() => this.encabezado.actual.set(datos));
    });
    inject(DestroyRef).onDestroy(() => this.encabezado.actual.set(null));

    // Al cambiar de sección, la sección nueva empieza desde arriba (su área tiene scroll propio).
    effect(() => {
      this.claveActual();
      untracked(() => this.contenido()?.nativeElement.scrollTo?.({ top: 0 }));
    });
    // Al cambiar de sección los grupos completos se pliegan, menos el de la sección actual;
    // después el usuario puede plegarlo o desplegar otros a mano.
    effect(() => {
      this.claveActual();
      const grupo = this.grupoActual();
      untracked(() => this.abiertos.set(new Set(grupo ? [grupo] : [])));
    });
    // Reacciona a cambios del id en la ruta (misma vista, otra declaración).
    effect(() => {
      const id = this.id();
      if (Number.isFinite(id) && id > 0) untracked(() => this.estado.iniciar(id));
    });
  }

  /**
   * Abre la declaración en otra pestaña: en captura como página web (no gasta Chromium en el
   * servidor); ya enviada, en PDF.
   */
  protected verDeclaracion(): void {
    if (this.abriendoVista()) return;
    if (this.estado.resumen()?.editable === false) {
      this.verPdf();
      return;
    }
    // La pestaña se abre antes de la petición para que no la detenga el bloqueador.
    const ventana = window.open('', '_blank');
    this.abriendoVista.set(true);
    this.declaraciones.vista(this.id()).subscribe({
      next: (html) => {
        this.abriendoVista.set(false);
        if (ventana) {
          ventana.document.open();
          ventana.document.write(html);
          ventana.document.close();
          paginarVista(ventana.document);
        }
      },
      error: (err) => {
        this.abriendoVista.set(false);
        if (ventana) ventana.close();
        this.toast.errorHttp(err, 'No se pudo abrir la declaración.');
      },
    });
  }

  private verPdf(): void {
    this.abriendoVista.set(true);
    this.declaraciones.pdf(this.id()).subscribe({
      next: (blob) => {
        this.abriendoVista.set(false);
        abrirPdf(blob);
      },
      error: (err) => {
        this.abriendoVista.set(false);
        this.toast.errorHttp(err, 'No se pudo abrir la declaración.');
      },
    });
  }

  protected rutaSeccion(s: SeccionMenu): string[] {
    return ['/declaraciones', String(this.id()), s.clave];
  }

  protected etiquetaEstado(s: SeccionMenu): string {
    if (!s.disponible) return 'Disponible pronto';
    if (s.estado === 'capturada') return 'Capturada';
    if (s.estado === 'ninguno') return 'Ninguno';
    return 'Pendiente';
  }
}
