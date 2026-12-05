import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DeclaracionEstado } from '../declaracion-estado';

/** Pantalla inicial de la declaración: avance y obligatorias pendientes. */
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
}
