import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export type OpcionAcceso = 'acceso' | 'registro' | 'solicitud';

/**
 * Marco de las pantallas de acceso (login y registro): panel blanco con logo y dirección,
 * panel vino con decoración y pie con las opciones. El contenido propio de cada pantalla
 * se proyecta en el panel vino. Se ajusta con las variables CSS `--acceso-ancho` (ancho
 * máximo del contenido) y `--acceso-gap` (separación vertical) puestas en el host.
 */
@Component({
  selector: 'app-acceso-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './acceso-layout.html',
  styleUrl: './acceso-layout.scss',
})
export class AccesoLayout {
  /** Opción del pie que se muestra activa. */
  readonly activa = input.required<OpcionAcceso>();
  /** Velo de salida al iniciar sesión. */
  readonly saliendo = input(false);

  // Apartados del Declaranet anterior que aún no se construyen: se muestran en gris.
  protected readonly opcionesPendientes = ['Guía de usuario', 'Aviso de privacidad'] as const;
}
