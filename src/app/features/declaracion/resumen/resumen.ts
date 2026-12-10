import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DeclaracionEstado } from '../declaracion-estado';
import {
  ARTICULO_41,
  AVISO_ACLARACION,
  BloqueCriterios,
  DOCUMENTACION_INTERESES,
  DOCUMENTACION_PATRIMONIAL,
  NO_SE_PRESENTA,
  TEXTO_ACLARACION,
} from './textos-inicio';

const TIPO_INTERESES = 5;

/** Pantalla inicial de la declaración: «Antes de comenzar», avance y obligatorias pendientes. */
@Component({
  selector: 'app-resumen',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './resumen.html',
  styleUrl: './resumen.scss',
})
export class Resumen {
  protected readonly estado = inject(DeclaracionEstado);

  protected readonly textoAclaracion = TEXTO_ACLARACION;
  protected readonly avisoAclaracion = AVISO_ACLARACION;

  protected readonly aclaracion = computed(
    () => this.estado.resumen()?.aclaracion === 'disponible',
  );
  protected readonly intereses = computed(
    () => this.estado.resumen()?.tipoMovimientoId === TIPO_INTERESES,
  );

  protected readonly encabezado = computed(() => {
    const prefijo = this.aclaracion() ? 'ACLARACIONES DE ' : '';
    return this.intereses()
      ? `CRITERIOS PARA LA PRESENTACIÓN DE ${prefijo}LA DECLARACIÓN DE SITUACIÓN DE INTERESES:`
      : `CRITERIOS PARA LA PRESENTACIÓN DE ${prefijo}LA DECLARACIÓN DE SITUACIÓN PATRIMONIAL Y DE INTERESES:`;
  });

  /** «Salir de la declaración» regresa a su lista: la de intereses o Mis declaraciones. */
  protected readonly rutaSalir = computed(() => (this.intereses() ? '/intereses' : '/home'));

  /** Botón cuando aún no hay ningún paso atendido. */
  protected readonly textoComenzar = computed(() =>
    this.intereses()
      ? 'Comenzar a llenar la declaración de intereses'
      : 'Comenzar a llenar la declaración',
  );

  /** Bloques del primer cuadro: documentación sugerida (o, en aclaración, el texto del artículo 41). */
  protected readonly documentacion = computed<BloqueCriterios | null>(() => {
    if (this.aclaracion()) return null;
    return this.intereses() ? DOCUMENTACION_INTERESES : DOCUMENTACION_PATRIMONIAL;
  });

  /** Bloques del segundo cuadro: casos en que no se presenta (patrimonial) o artículo 41 (aclaración). */
  protected readonly criterios = computed<BloqueCriterios[]>(() => {
    if (this.intereses()) return [];
    return this.aclaracion() ? [ARTICULO_41] : NO_SE_PRESENTA;
  });
}
