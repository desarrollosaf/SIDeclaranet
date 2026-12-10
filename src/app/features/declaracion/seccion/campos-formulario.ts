import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { OpcionCatalogo } from '../../../core/services/secciones.service';
import { Fecha } from '../../../shared/fecha/fecha';
import { Icono } from '../../../shared/icono/icono';
import { Mayusculas } from '../../../shared/mayusculas/mayusculas';
import { SearchableSelect } from '../../../shared/searchable-select/searchable-select';
import { SoloNumeros, patronSoloDigitos } from '../../../shared/solo-numeros/solo-numeros';
import { CampoSeccion } from '../secciones';
import { BloqueCampos } from './formulario-dinamico';
import { opcionesDeCampo } from './formulario-seccion';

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
  /** Prefijo de los ids (evita choques si hay dos formularios en pantalla). */
  readonly prefijo = input('campo');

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

  protected invalido(nombre: string): boolean {
    const c = this.form().controls[nombre];
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  protected mensajeError(campo: CampoSeccion): string {
    const errores = this.form().controls[campo.nombre]?.errors;
    if (!errores) return '';
    if (errores['required']) return 'Este campo es obligatorio.';
    if (errores['email']) return 'Captura un correo válido, por ejemplo nombre@dominio.com.';
    if (errores['moneda']) return 'Captura un monto válido, sin negativos y con hasta 2 decimales.';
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
