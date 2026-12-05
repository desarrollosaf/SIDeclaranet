import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
} from '@angular/core';
import { OpcionCatalogo, MotivoBajaPeticion } from '../../../core/services/secciones.service';
import { Modal } from '../../../shared/modal/modal';
import { ConfigSeccion } from '../secciones';
import { CamposFormulario } from './campos-formulario';
import { FormularioDinamico } from './formulario-dinamico';
import { MOTIVO_BAJA_OTRO } from './tipos-operacion';

// Formulario del modal: motivo (catálogo motivosBaja) y «Especifique» solo si el motivo es «otro».
const CONFIG_BAJA: ConfigSeccion = {
  clave: 'baja',
  titulo: 'Motivo de baja',
  ayuda: [],
  campos: [
    {
      nombre: 'motivoBajaId',
      etiqueta: 'Motivo de baja: *',
      tipo: 'select',
      requerido: true,
      catalogo: 'motivosBaja',
      ancho: 'completo',
    },
    {
      nombre: 'motivoBaja',
      etiqueta: 'Especifique motivo de baja: *',
      tipo: 'texto',
      requerido: true,
      maxLength: 255,
      placeholder: 'ESPECIFIQUE',
      ancho: 'completo',
      visibleSi: { campo: 'motivoBajaId', valores: [MOTIVO_BAJA_OTRO] },
    },
  ],
};

/** Modal de baja de un registro ya enviado: pide el motivo antes de confirmar. */
@Component({
  selector: 'app-modal-baja',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Modal, CamposFormulario],
  template: `
    <app-modal
      tamano="md"
      titulo="Dar de baja"
      subtitulo="El registro ya fue enviado: indica el motivo de la baja"
      [bloqueado]="guardando()"
      (cerrar)="cerrarModal()"
    >
      <form id="baja-form" (submit)="confirmarBaja($event)" novalidate>
        <app-campos-formulario
          prefijo="baja"
          [form]="formulario.form()"
          [bloques]="formulario.bloques()"
          [catalogos]="{ motivosBaja: motivos() }"
        />
        @if (errores().length) {
          <ul class="errores" role="alert">
            @for (e of errores(); track $index) {
              <li>{{ e }}</li>
            }
          </ul>
        }
      </form>
      <div modal-pie class="acciones-baja">
        <button
          type="button"
          class="btn btn--outline"
          [disabled]="guardando()"
          (click)="cerrarModal()"
        >
          Cancelar
        </button>
        <button type="submit" form="baja-form" class="btn btn--primary" [disabled]="guardando()">
          Dar de baja
        </button>
      </div>
    </app-modal>
  `,
  styles: `
    .errores {
      margin: 0.75rem 0 0;
      padding-left: 1.1rem;
      font-size: 0.8rem;
      color: var(--brand-danger);
    }
    .acciones-baja {
      display: flex;
      gap: 0.6rem;
      justify-content: flex-end;
    }
  `,
})
export class ModalBaja {
  readonly motivos = input.required<OpcionCatalogo[]>();
  readonly guardando = input(false);
  /** Mensajes del servidor (400) para mostrar bajo el formulario. */
  readonly errores = input<string[]>([]);

  readonly confirmar = output<MotivoBajaPeticion>();
  readonly cerrar = output<void>();

  protected readonly formulario = new FormularioDinamico(
    {
      config: () => CONFIG_BAJA,
      tipoMovimientoId: () => null,
      soloLectura: () => false,
      opcionesDe: () => {
        throw new Error('El modal de baja no tiene selects dependientes');
      },
      alFallarOpciones: () => undefined,
    },
    inject(DestroyRef),
  );

  constructor() {
    this.formulario.preparar();
  }

  protected confirmarBaja(evento: Event): void {
    evento.preventDefault();
    const form = this.formulario.form();
    if (form.invalid) {
      form.markAllAsTouched();
      return;
    }
    const v = this.formulario.valores();
    this.confirmar.emit({
      motivoBajaId: Number(v['motivoBajaId']),
      motivoBaja: (v['motivoBaja'] as string | null) ?? null,
    });
  }

  protected cerrarModal(): void {
    if (!this.guardando()) this.cerrar.emit();
  }
}
