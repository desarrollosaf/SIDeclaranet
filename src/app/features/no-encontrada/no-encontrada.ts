import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Pantalla 404 en la misma dirección escrita, sin menú ni sesión; el logo lleva al inicio. */
@Component({
  imports: [RouterLink],
  selector: 'app-no-encontrada',
  styleUrl: './no-encontrada.scss',
  templateUrl: './no-encontrada.html',
})
export class NoEncontrada {
  protected readonly anio = new Date().getFullYear();
}
