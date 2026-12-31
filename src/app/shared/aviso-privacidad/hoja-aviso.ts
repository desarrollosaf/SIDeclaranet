import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { AvisoPrivacidad } from './aviso-privacidad';

/** El aviso de privacidad en una hoja sobre las pantallas de acceso. Se sale con la barra o Esc. */
@Component({
  selector: 'app-hoja-aviso',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AvisoPrivacidad],
  template: `
    <div class="hoja">
      <header class="hoja__cabeza">
        <h2 class="hoja__titulo" tabindex="-1" #titulo>Aviso de privacidad</h2>
      </header>
      <div class="lector" tabindex="0">
        <app-aviso-privacidad />
      </div>
      @if (pideAceptar()) {
        <div class="fin">
          <button type="button" class="aceptar" (click)="acepta.emit()">
            Acepto el aviso de privacidad
          </button>
        </div>
      }
    </div>
  `,
  styleUrl: './hoja-aviso.scss',
})
export class HojaAviso {
  readonly pideAceptar = input(false);
  readonly acepta = output<void>();
  private readonly titulo = viewChild.required<ElementRef<HTMLElement>>('titulo');

  constructor() {
    afterNextRender(() => this.titulo().nativeElement.focus({ preventScroll: true }));
  }
}
