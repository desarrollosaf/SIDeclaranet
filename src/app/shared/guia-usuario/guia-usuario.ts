import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { CAPTURAS, DUDAS, Paso, TEMAS } from './guia-datos';

const limitar = (valor: number, minimo: number) => Math.min(0, Math.max(minimo, valor));

/** Acerca la captura al recuadro del paso, sin dejar huecos en la cámara. */
function encuadrar(paso: Paso, ancho: number, alto: number) {
  const [x, y, w, h] = paso.zona;
  const a = CAPTURAS[paso.captura];
  const escala = Math.max(
    alto / (ancho * a),
    1,
    Math.min(2.3, 0.66 / w, (0.6 * alto) / (h * ancho * a)),
  );
  const iw = ancho * escala;
  const ih = iw * a;
  const dx = limitar(ancho / 2 - (x + w / 2) * iw, ancho - iw);
  const dy = limitar(alto / 2 - (y + h / 2) * ih, alto - ih);
  const margen = 5 / escala;
  const lado = (f: number, signo: number) => `calc(${f * 100}% + ${signo * margen}px)`;
  return {
    ancho,
    alto: ancho * a,
    transform: `translate(${dx}px, ${dy}px) scale(${escala})`,
    aro: { left: lado(x, -1), top: lado(y, -1), width: lado(w, 2), height: lado(h, 2) },
    z: 1 / escala,
  };
}

/** Guía de usuario paso a paso: temas, pasos y una cámara que señala dónde hacer clic. */
@Component({
  selector: 'app-guia-usuario',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './guia-usuario.html',
  styleUrl: './guia-usuario.scss',
  host: { '(document:keydown)': 'alTeclear($event)' },
})
export class GuiaUsuario {
  protected readonly temas = TEMAS;
  protected readonly dudas = DUDAS;

  /** Índice del tema; el que sigue al último es «Dudas». */
  protected readonly tema = signal(0);
  protected readonly paso = signal(0);
  protected readonly actual = computed(() => TEMAS[this.tema()]);
  protected readonly inicio = computed(() => this.tema() === 0 && this.paso() === 0);
  protected readonly textoSiguiente = computed(() => {
    const tema = this.actual();
    if (!tema || this.paso() < tema.pasos.length - 1) return 'Siguiente';
    return TEMAS[this.tema() + 1] ? 'Siguiente tema' : 'Ver dudas';
  });

  private readonly medida = signal({ ancho: 0, alto: 0 });
  /** Una sola capa; al cambiar de captura Angular funde la nueva sobre la anterior. */
  protected readonly capas = computed(() => {
    const paso = this.actual()?.pasos[this.paso()];
    const { ancho, alto } = this.medida();
    return paso && ancho ? [{ nombre: paso.captura, ...encuadrar(paso, ancho, alto) }] : [];
  });

  private readonly titulo = viewChild.required<ElementRef<HTMLElement>>('titulo');
  private readonly camara = viewChild.required<ElementRef<HTMLElement>>('camara');
  private readonly pestanas = viewChild.required<ElementRef<HTMLElement>>('pestanas');
  private readonly lista = viewChild<ElementRef<HTMLElement>>('lista');
  private espera?: ReturnType<typeof setTimeout>;

  constructor() {
    const destruir = inject(DestroyRef);
    destruir.onDestroy(() => clearTimeout(this.espera));

    afterNextRender(() => {
      this.titulo().nativeElement.focus({ preventScroll: true });
      if (typeof ResizeObserver === 'undefined') return;
      const observador = new ResizeObserver(([{ target }]) => {
        const { clientWidth: ancho, clientHeight: alto } = target;
        // Oculta (pestaña de dudas) mide cero: se conserva la anterior.
        if (ancho) this.medida.set({ ancho, alto });
      });
      observador.observe(this.camara().nativeElement);
      destruir.onDestroy(() => observador.disconnect());
    });

    // La pestaña y el paso elegidos quedan a la vista.
    effect(() => {
      const tema = this.tema();
      const paso = this.paso();
      clearTimeout(this.espera);
      // Se espera a que termine de desplegarse el texto del paso.
      this.espera = setTimeout(() => this.alaVista(tema, paso), 420);
    });
  }

  protected irATema(tema: number, paso = 0): void {
    this.tema.set(tema);
    this.paso.set(paso);
  }

  protected mover(direccion: 1 | -1): void {
    const tema = this.actual();
    const destino = this.paso() + direccion;
    if (tema && destino >= 0 && destino < tema.pasos.length) {
      this.paso.set(destino);
    } else if (direccion > 0) {
      if (tema) this.irATema(this.tema() + 1);
    } else if (this.tema() > 0) {
      this.irATema(this.tema() - 1, TEMAS[this.tema() - 1].pasos.length - 1);
    }
  }

  protected alTeclear(evento: KeyboardEvent): void {
    const campo = (evento.target as HTMLElement).closest?.('input, textarea, select');
    if (campo || evento.altKey || evento.ctrlKey || evento.metaKey) return;
    if (evento.key !== 'ArrowRight' && evento.key !== 'ArrowLeft') return;
    evento.preventDefault();
    this.mover(evento.key === 'ArrowRight' ? 1 : -1);
  }

  private alaVista(tema: number, paso: number): void {
    const barra = this.pestanas().nativeElement;
    const pestana = barra.children[tema] as HTMLElement | undefined;
    if (pestana) {
      barra.scrollTo?.({
        left: pestana.offsetLeft - barra.offsetLeft - (barra.clientWidth - pestana.offsetWidth) / 2,
        behavior: 'smooth',
      });
    }
    const lista = this.lista()?.nativeElement;
    const item = lista?.children[paso] as HTMLElement | undefined;
    if (!lista || !item) return;
    const arriba = item.offsetTop - lista.offsetTop;
    const abajo = arriba + item.offsetHeight;
    if (arriba < lista.scrollTop) lista.scrollTo?.({ top: arriba, behavior: 'smooth' });
    else if (abajo > lista.scrollTop + lista.clientHeight) {
      lista.scrollTo?.({ top: abajo - lista.clientHeight, behavior: 'smooth' });
    }
  }
}
