import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HojaAviso } from '../aviso-privacidad/hoja-aviso';
import { GuiaUsuario } from '../guia-usuario/guia-usuario';

export type OpcionAcceso = 'acceso' | 'registro' | 'solicitud';
/** Vista flotante sobre la pantalla actual (query param `ver`). */
export type VistaAcceso = 'guia' | 'aviso';

const VISTAS: readonly string[] = ['guia', 'aviso'];
const ORDEN: readonly OpcionAcceso[] = ['acceso', 'registro', 'solicitud'];

interface Caja {
  left: number;
  top: number;
  width: number;
  height: number;
}

// El marco se vuelve a crear en cada ruta: aquí se recuerda lo del anterior para que la
// pastilla se deslice desde donde estaba y las entradas no se repitan al navegar.
let ultimaPastilla: Caja | null = null;
let opcionAnterior: OpcionAcceso | null = null;
let habiaLogo = false;

/**
 * Marco de las pantallas de acceso: fondo vino, logo y lema, isla con el contenido
 * proyectado y barra de opciones. La guía y el aviso flotan sobre la pantalla actual
 * (`?ver=`) sin destruirla, para no perder lo escrito.
 */
@Component({
  selector: 'app-acceso-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, HojaAviso, GuiaUsuario],
  templateUrl: './acceso-layout.html',
  styleUrl: './acceso-layout.scss',
  host: { '(document:keydown.escape)': 'cerrar()' },
})
export class AccesoLayout {
  /** Opción de la barra que corresponde a la pantalla. */
  readonly activa = input.required<OpcionAcceso>();
  /** Velo de salida al iniciar sesión. */
  readonly saliendo = input(false);
  /** Isla a pantalla completa, sin logo ni lema. */
  readonly llena = input(false);
  /** Con `llena`: el alto se ajusta a la ventana y el contenido se desplaza por dentro. */
  readonly fija = input(false);
  /** El aviso de privacidad ofrece aceptarlo (registro). */
  readonly pideAviso = input(false);
  readonly aceptaAviso = output<void>();

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly barra = viewChild.required<ElementRef<HTMLElement>>('barra');
  private readonly pastilla = viewChild.required<ElementRef<HTMLElement>>('pastilla');

  protected readonly ver = signal<VistaAcceso | null>(null);
  protected readonly marcada = computed(() => this.ver() ?? this.activa());

  /** Solo la primera vez: la isla sube y el logo se dibuja. */
  protected readonly primera = opcionAnterior === null;
  protected readonly entraLogo = !habiaLogo;
  private readonly previa = opcionAnterior;
  /** Lado desde el que entra el contenido: el de la opción elegida. */
  protected readonly lado = computed(() =>
    this.previa && ORDEN.indexOf(this.activa()) < ORDEN.indexOf(this.previa) ? -1 : 1,
  );

  /** Elemento que abrió la vista flotante, para devolverle el foco al cerrarla. */
  private origen: HTMLElement | null = null;

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const valor = params.get('ver');
      const nueva = valor && VISTAS.includes(valor) ? (valor as VistaAcceso) : null;
      const anterior = this.ver();
      if (nueva && !anterior) this.origen = document.activeElement as HTMLElement | null;
      this.ver.set(nueva);
      if (anterior && !nueva) this.devolverFoco(anterior);
    });

    afterRenderEffect(() => {
      habiaLogo = !this.llena() && !this.ver();
      opcionAnterior = this.activa();
      this.marcada();
      this.colocar();
    });

    const destruir = inject(DestroyRef);
    afterNextRender(() => {
      // La barra cambia de tamaño con la ventana y al cargar las fuentes.
      if (typeof ResizeObserver !== 'undefined') {
        const observador = new ResizeObserver(() => this.colocar());
        observador.observe(this.barra().nativeElement);
        destruir.onDestroy(() => observador.disconnect());
      }
      void document.fonts?.ready.then(() => this.colocar());
    });
  }

  /** Coloca la pastilla en la opción activa: solo cambia al elegir, no al pasar el cursor. */
  private colocar(): void {
    const enlace = this.enlace(this.marcada());
    if (!enlace?.offsetWidth) return;
    const pastilla = this.pastilla().nativeElement;
    // Recién creado el marco: parte de donde estaba en la pantalla anterior.
    if (!pastilla.style.width && ultimaPastilla) {
      this.pintar(ultimaPastilla);
      void pastilla.offsetWidth;
    }
    ultimaPastilla = {
      left: enlace.offsetLeft,
      top: enlace.offsetTop,
      width: enlace.offsetWidth,
      height: enlace.offsetHeight,
    };
    this.pintar(ultimaPastilla);
  }

  private pintar({ left, top, width, height }: Caja): void {
    Object.assign(this.pastilla().nativeElement.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
    });
  }

  protected aceptar(): void {
    this.aceptaAviso.emit();
    this.cerrar();
  }

  /** Quita la guía o el aviso y regresa a la pantalla que estaba debajo. */
  protected cerrar(): void {
    if (!this.ver()) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ver: null },
      queryParamsHandling: 'merge',
    });
  }

  private enlace(opcion: string): HTMLElement | null {
    return this.barra().nativeElement.querySelector(`[data-opcion="${opcion}"]`);
  }

  private devolverFoco(vista: VistaAcceso): void {
    afterNextRender(
      () => {
        const origen = this.origen;
        const destino =
          origen?.isConnected && origen !== document.body ? origen : this.enlace(vista);
        destino?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }
}
