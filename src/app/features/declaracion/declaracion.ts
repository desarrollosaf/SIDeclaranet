import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  DeclaracionResumen,
  DeclaracionesService,
} from '../../core/services/declaraciones.service';
import { ToastService } from '../../core/services/toast.service';

// Marcador de la ruta /declaraciones/:id: la fase 2 lo reemplaza por el marco con el menú
// de secciones y el avance.
@Component({
  selector: 'app-declaracion',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './declaracion.html',
})
export class Declaracion {
  private readonly declaraciones = inject(DeclaracionesService);
  private readonly toast = inject(ToastService);

  protected readonly resumen = signal<DeclaracionResumen | null>(null);

  constructor() {
    const id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
    this.declaraciones.resumen(id).subscribe({
      next: (resumen) => this.resumen.set(resumen),
      error: (err: unknown) => this.toast.errorHttp(err, 'No se encontró la declaración.'),
    });
  }
}
