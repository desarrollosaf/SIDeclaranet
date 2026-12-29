import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvisoPrivacidad } from '../aviso-privacidad/aviso-privacidad';
import { Modal } from '../modal/modal';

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
  imports: [RouterLink, Modal, AvisoPrivacidad],
  templateUrl: './acceso-layout.html',
  styleUrl: './acceso-layout.scss',
})
export class AccesoLayout {
  /** Opción del pie que se muestra activa. */
  readonly activa = input.required<OpcionAcceso>();
  /** Velo de salida al iniciar sesión. */
  readonly saliendo = input(false);
  protected readonly avisoAbierto = signal(false);
}
