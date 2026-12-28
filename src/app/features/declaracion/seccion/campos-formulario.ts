import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { OpcionCatalogo } from '../../../core/services/secciones.service';
import { Fecha } from '../../../shared/fecha/fecha';
import { Icono } from '../../../shared/icono/icono';
import { Mayusculas } from '../../../shared/mayusculas/mayusculas';
import { SearchableSelect } from '../../../shared/searchable-select/searchable-select';
import {
  ModoSoloNumeros,
  SoloNumeros,
  patronSoloDigitos,
} from '../../../shared/solo-numeros/solo-numeros';
import { CampoSeccion } from '../secciones';
import { BloqueCampos } from './formulario-dinamico';
import { opcionesDeCampo, textoOpcionRadio } from './formulario-seccion';

export interface OpcionRadio {
  id: number | string;
  nombre: string;
}

/** Pinta los campos de un formulario dirigido por configuración (bloques ya filtrados por visibilidad). */
@Component({
  selector: 'app-campos-formulario',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, Fecha, Icono, Mayusculas, SearchableSelect, SoloNumeros],
  templateUrl: './campos-formulario.html',
  styleUrl: './campos-formulario.scss',
})
export class CamposFormulario {
  readonly form = input.required<FormGroup>();
  readonly bloques = input.required<BloqueCampos[]>();
  readonly catalogos = input<Record<string, OpcionCatalogo[]>>({});
  /** Opciones cargadas de los selects dependientes, por nombre de campo. */
  readonly dependientes = input<Record<string, OpcionCatalogo[]>>({});
  readonly fijos = input<Record<string, string | null> | undefined>(undefined);
  /**
   * Antes de aplicar la elección de un radio: devuelve null si no hace falta preguntar o una
   * promesa con la respuesta (true = aplicar el cambio, false = dejar todo como estaba).
   */
  readonly confirmarRadio = input<
    ((campo: CampoSeccion, opcion: OpcionRadio) => Promise<boolean> | null) | null
  >(null);
  /** Prefijo de los ids (evita choques si hay dos formularios en pantalla). */
  readonly prefijo = input('campo');
  /** Cada bloque va en su propia tarjeta con su título (formulario de sección única). */
  readonly tarjetas = input(false);
  /** Montos en una columna a la derecha con «$» (hoja de ingresos del viejo). */
  readonly montosEnColumna = input(false);

  /** La hoja de montos solo aplica a bloques con montos; los demás (p. ej. fechas) van en rejilla normal. */
  protected conMontos(campos: readonly CampoSeccion[]): boolean {
    return campos.some((c) => c.tipo === 'moneda' || c.tipo === 'calculado');
  }

  /** Nombre del primer campo fijo: ahí se muestra, una sola vez, la leyenda del padrón. */
  protected readonly primerFijo = computed(
    () =>
      this.bloques()
        .flatMap((b) => b.campos)
        .find((c) => c.fijo)?.nombre ?? null,
  );

  protected opciones(campo: CampoSeccion) {
    return opcionesDeCampo(campo, this.catalogos(), this.dependientes());
  }

  protected valorFijo(campo: CampoSeccion): string {
    return this.fijos()?.[campo.fijo ?? campo.nombre] ?? '';
  }

  /** «SÍ» / «NO» se muestran como «Sí» / «No», igual que la pastilla de las listas. */
  protected readonly textoOpcion = textoOpcionRadio;

  /**
   * Si el cambio pide confirmación, se detiene el clic del radio (con mouse o teclado) y solo se
   * aplica el valor cuando el usuario acepta: cancelar deja la selección y los campos intactos.
   */
  protected alElegirRadio(evento: Event, campo: CampoSeccion, opcion: OpcionRadio): void {
    const control = this.form().controls[campo.nombre];
    if (!control || control.value === opcion.id) return;
    const pregunta = this.confirmarRadio()?.(campo, opcion);
    if (!pregunta) return;
    evento.preventDefault();
    void pregunta.then((aceptado) => {
      if (!aceptado) return;
      // Se aplica cuando el navegador ya terminó de cancelar el clic (si no, restauraría el radio).
      setTimeout(() => {
        control.setValue(opcion.id);
        control.markAsDirty();
        control.markAsTouched();
      });
    });
  }

  /** Radio editable todavía sin elegir. */
  protected sinRespuesta(nombre: string): boolean {
    const c = this.form().controls[nombre];
    return !!c && c.enabled && (c.value === null || c.value === undefined || c.value === '');
  }

  protected invalido(nombre: string): boolean {
    const c = this.form().controls[nombre];
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  protected mensajeError(campo: CampoSeccion): string {
    const errores = this.form().controls[campo.nombre]?.errors;
    if (!errores) return '';
    // Fecha con texto que no se pudo aplicar: el propio componente ya muestra su aviso.
    if (errores['fechaEscrita']) return '';
    if (errores['required']) return 'Este campo es obligatorio.';
    if (errores['email']) return 'Captura un correo válido, por ejemplo nombre@dominio.com.';
    // Antes que el patrón general: su mensaje es más preciso.
    if (errores['patronSegun']) return String(errores['patronSegun']);
    if (errores['pattern']) return campo.mensajePatron ?? 'El formato no es válido.';
    if (errores['rango']) return String(errores['rango']);
    if (errores['maxlength']) return `Máximo ${campo.maxLength} caracteres.`;
    if (errores['sinEtiquetas']) return String(errores['sinEtiquetas']);
    return 'El valor no es válido.';
  }

  protected anchoClase(campo: CampoSeccion): string {
    return campo.ancho && campo.ancho !== 'normal' ? `campo--${campo.ancho}` : '';
  }

  protected mayusculas(campo: CampoSeccion): boolean {
    return campo.mayusculas ?? (campo.tipo === 'texto' || campo.tipo === 'textarea');
  }

  /** `numero` es una cantidad (admite pegar `25,000.00`); los demás numéricos, solo dígitos. */
  protected modoNumeros(campo: CampoSeccion): ModoSoloNumeros | 'ninguno' {
    if (campo.tipo === 'numero') return 'entero';
    return this.soloEnteros(campo) ? 'enteros' : 'ninguno';
  }

  /** Teléfono, número o texto cuyo patrón solo admite dígitos (CP de México, extensiones). */
  protected soloEnteros(campo: CampoSeccion): boolean {
    if (campo.tipo === 'telefono' || campo.tipo === 'numero') return true;
    return campo.tipo === 'texto' && patronSoloDigitos(campo.patron);
  }

  /** Etiqueta sin «:» ni «*» finales (el selector de fecha agrega su propio asterisco). */
  protected etiquetaLimpia(campo: CampoSeccion): string {
    return campo.etiqueta.replace(/[:\s*]+$/, '');
  }
}
