import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { EncabezadoDeclaracionService } from '../../core/services/encabezado-declaracion.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import {
  MenuEntrada,
  MenuGrupo,
  MenuHoja,
  aplanarMenu,
  esGrupo,
  menuParaRoles,
  rutaActiva,
} from '../../core/access/menu';
import { AuthService } from '../../core/services/auth.service';
import { SesionInactividadService } from '../../core/services/sesion-inactividad.service';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService } from '../../core/services/toast.service';
import { esErrorDeRed } from '../../shared/utils/descarga';
import { Icono, NombreIcono } from '../../shared/icono/icono';

const CLAVE_COLAPSADO = 'declaranet.menu.colapsado';
const ANCHO_ANGOSTO = 980;
// En celular la isla se vuelve una barra horizontal arriba del contenido.
const ANCHO_MOVIL = 640;

const esMovil = (): boolean => typeof window !== 'undefined' && window.innerWidth <= ANCHO_MOVIL;

function leerColapsado(): boolean {
  try {
    const guardado = localStorage.getItem(CLAVE_COLAPSADO);
    if (guardado === '1') return true;
    if (guardado === '0') return false;
  } catch {
    // Sin almacenamiento: se usa el valor por defecto.
  }
  return typeof window !== 'undefined' && window.innerWidth < ANCHO_ANGOSTO;
}

/** Ruta sin query params ni fragmento. */
const rutaSinQuery = (url: string): string => url.split(/[?#]/)[0];

/**
 * Al cambiar de pantalla (p. ej. de una sección de la declaración a la siguiente) el
 * contenido vuelve arriba. Abrir o cerrar un modal hijo (la ruta nueva extiende a la
 * anterior o al revés) y cambiar solo query params conserva la posición.
 */
export function debeIrArriba(desde: string, hacia: string): boolean {
  const a = rutaSinQuery(desde);
  const b = rutaSinQuery(hacia);
  if (a === b) return false;
  // Dentro de una declaración, «Antes de comenzar» y cada sección son pantallas distintas.
  if (/^\/declaraciones\/\d+/.test(a) && /^\/declaraciones\/\d+/.test(b)) return true;
  return !b.startsWith(a + '/') && !a.startsWith(b + '/');
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterLink, RouterOutlet, Icono],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private cerrandoSesion = false;
  private readonly contenedor = viewChild<ElementRef<HTMLElement>>('contenedor');
  private urlAnterior = this.router.url;
  protected readonly temaService = inject(ThemeService);

  protected readonly user = this.authService.currentUser;
  protected readonly anio = new Date().getFullYear();
  protected readonly menu = computed<MenuEntrada[]>(() => menuParaRoles(this.user()?.roles));
  protected readonly rolesTexto = computed(() => this.user()?.roles.join(', ') ?? '');
  protected readonly iniciales = computed(() => {
    const partes = (this.user()?.nombre ?? '').trim().split(/\s+/).filter(Boolean);
    return ((partes[0]?.[0] ?? '') + (partes[1]?.[0] ?? '')).toUpperCase() || '?';
  });

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  protected readonly activa = computed(() => rutaActiva(this.url(), aplanarMenu(this.menu())));
  /** Título, tipo y estado de entrega de la declaración abierta (null fuera de una declaración). */
  protected readonly declaracion = inject(EncabezadoDeclaracionService).actual;

  /** Dentro de una declaración no va el menú principal: la pantalla es solo pasos y contenido. */
  protected readonly enDeclaracion = computed(() =>
    /^\/declaraciones\/\d+(\/|$|\?)/.test(this.url()),
  );

  protected readonly colapsado = signal(leerColapsado());
  /** Celular: siempre la isla (horizontal), sin menú expandido. */
  protected readonly movil = signal(esMovil());
  /** Grupos desplegados en el lateral expandido (solo uno a la vez). */
  protected readonly expandidos = signal<ReadonlySet<string>>(new Set());
  /** Grupo cuyo panel flotante está abierto en el modo colapsado. */
  protected readonly panelGrupo = signal<MenuGrupo | null>(null);
  protected readonly panelTop = signal(0);
  protected readonly usuarioAbierto = signal(false);

  protected readonly esGrupo = esGrupo;
  /** Celular: la barra de módulos se reparte en dos pisos si no cabe en uno. */
  protected readonly columnasIsla = computed(() => {
    const n = this.menu().length;
    return n > 5 ? Math.ceil(n / 2) : n;
  });

  constructor() {
    // Cierre de sesión por inactividad (2 h, cada actividad renueva el plazo).
    const sesion = inject(SesionInactividadService);
    sesion.iniciar();
    inject(DestroyRef).onDestroy(() => sesion.detener());

    // El grupo con la ruta activa queda desplegado.
    effect(() => {
      const activa = this.activa();
      const grupo = this.menu().find(
        (e): e is MenuGrupo => esGrupo(e) && e.hijos.some((h) => h.ruta === activa),
      );
      if (grupo) {
        untracked(() => {
          if (!this.expandidos().has(grupo.etiqueta)) {
            this.expandidos.set(new Set([grupo.etiqueta]));
          }
        });
      }
    });

    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        if (debeIrArriba(this.urlAnterior, e.urlAfterRedirects)) {
          this.contenedor()?.nativeElement.scrollTo({ top: 0, behavior: 'instant' });
        }
        this.urlAnterior = e.urlAfterRedirects;
        this.cerrarPaneles();
        // En pantallas angostas el lateral expandido es una capa: se cierra al navegar.
        if (window.innerWidth < ANCHO_ANGOSTO) this.colapsado.set(true);
      });
  }

  protected grupoActivo(grupo: MenuGrupo): boolean {
    const activa = this.activa();
    return !!activa && grupo.hijos.some((h) => h.ruta === activa);
  }

  protected nombreCorto(entrada: MenuGrupo | MenuHoja): string {
    return entrada.corto ?? entrada.etiqueta;
  }

  protected iconoHoja(hoja: MenuHoja): NombreIcono {
    return hoja.icono ?? 'documento';
  }

  protected alternarColapsado(): void {
    const valor = !this.colapsado();
    this.colapsado.set(valor);
    this.cerrarPaneles();
    try {
      localStorage.setItem(CLAVE_COLAPSADO, valor ? '1' : '0');
    } catch {
      // Sin almacenamiento: no se persiste.
    }
  }

  protected alternarGrupo(grupo: MenuGrupo): void {
    // Acordeón: abrir un grupo cierra los demás.
    this.expandidos.update((s) =>
      s.has(grupo.etiqueta) ? new Set<string>() : new Set([grupo.etiqueta]),
    );
  }

  protected alternarPanel(grupo: MenuGrupo, evento: Event): void {
    this.usuarioAbierto.set(false);
    if (this.panelGrupo() === grupo) {
      this.panelGrupo.set(null);
      return;
    }
    const caja = (evento.currentTarget as HTMLElement).getBoundingClientRect();
    // En celular el panel se abre debajo de la barra; en escritorio, a la altura del botón.
    this.panelTop.set(this.movil() ? caja.bottom + 6 : Math.max(8, caja.top - 6));
    this.panelGrupo.set(grupo);
  }

  protected alternarUsuario(): void {
    this.panelGrupo.set(null);
    this.usuarioAbierto.update((v) => !v);
  }

  protected cerrarPaneles(): void {
    this.panelGrupo.set(null);
    this.usuarioAbierto.set(false);
  }

  @HostListener('document:click', ['$event'])
  protected clicFuera(evento: Event): void {
    const destino = evento.target as HTMLElement | null;
    if (this.usuarioAbierto() && !destino?.closest('.usr')) this.usuarioAbierto.set(false);
    if (this.panelGrupo() && !destino?.closest('.flotante, .mod')) this.panelGrupo.set(null);
  }

  @HostListener('document:keydown', ['$event'])
  protected teclado(evento: KeyboardEvent): void {
    if (evento.key === 'Escape' && (this.panelGrupo() || this.usuarioAbierto())) {
      this.cerrarPaneles();
    }
  }

  @HostListener('window:resize')
  protected alRedimensionar(): void {
    this.movil.set(esMovil());
    // Al achicar la ventana el lateral pasa solo a modo isla (sin guardar la preferencia).
    if (window.innerWidth < ANCHO_ANGOSTO) this.colapsado.set(true);
    this.cerrarPaneles();
  }

  logout(): void {
    if (this.cerrandoSesion) return;
    this.cerrandoSesion = true;
    this.authService.cerrarSesion().subscribe({
      next: () => {
        this.cerrandoSesion = false;
        void this.router.navigateByUrl('/login');
      },
      error: (err) => {
        this.cerrandoSesion = false;
        // Sin red ya avisa el interceptor.
        if (!esErrorDeRed(err)) this.toast.error('No se pudo cerrar la sesión. Intenta de nuevo.');
      },
    });
  }
}
