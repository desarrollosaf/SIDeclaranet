import { HttpErrorResponse } from '@angular/common/http';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import {
  DatosRegistro,
  OpcionCatalogo,
  RegistroService,
} from '../../core/services/registro.service';
import { ToastService } from '../../core/services/toast.service';
import { AccesoLayout } from '../../shared/acceso-layout/acceso-layout';
import { Ayuda } from '../../shared/ayuda/ayuda';
import {
  coincideCon,
  EMAIL,
  MENSAJE_SIN_ETIQUETAS,
  noVacio,
  RFC,
  sinEtiquetas,
} from '../../shared/utils/validadores';
import { validarCurpContraDatos } from '../../shared/utils/curp-nombre';
import { SearchableSelect } from '../../shared/searchable-select/searchable-select';

// Mismas reglas que el backend (registro.dto.ts): CURP con mes y día válidos.
export const CURP_REGISTRO =
  /^[A-Z]{4}\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[HMX][A-Z]{2}[A-Z]{3}[A-Z\d]\d$/;
const HOMOCLAVE = /^[A-Z0-9]{3}$/;
// Igual que el padrón de SIMCG: de 1 a 7 dígitos.
const CVE_ISSEMYM = /^\d{1,7}$/;

type Campo =
  | 'rfc'
  | 'homoclave'
  | 'curp'
  | 'nombre'
  | 'primerApellido'
  | 'segundoApellido'
  | 'cveIssemym'
  | 'tipoDependencia'
  | 'tipoDireccion'
  | 'tipoDepartamento'
  | 'email'
  | 'confirmarEmail'
  | 'password'
  | 'confirmarPassword'
  | 'aceptaAviso';

type Apartado = 'personales' | 'adscripcion';

const CAMPOS_PERSONALES: Campo[] = [
  'rfc',
  'homoclave',
  'curp',
  'nombre',
  'primerApellido',
  'segundoApellido',
  'cveIssemym',
];
const CAMPOS_ADSCRIPCION: Campo[] = [
  'tipoDependencia',
  'tipoDireccion',
  'tipoDepartamento',
  'email',
  'confirmarEmail',
  'password',
  'confirmarPassword',
];

type CampoString = Exclude<
  Campo,
  'tipoDependencia' | 'tipoDireccion' | 'tipoDepartamento' | 'aceptaAviso'
>;

interface CampoTexto {
  campo: CampoString;
  etiqueta: string;
  placeholder: string;
  maxlength: number;
  /** Columnas que ocupa en la rejilla de 6. */
  span: 2 | 3 | 4 | 6;
  mayusculas?: boolean;
  tipo?: 'text' | 'email';
}

const MENSAJES_FORMATO: Partial<Record<Campo, string>> = {
  rfc: 'El RFC debe tener 4 letras y 6 dígitos, sin homoclave (ej. ABCD800101).',
  homoclave: 'La homoclave debe tener 3 caracteres, letras o números.',
  curp: 'La CURP debe tener 18 caracteres con el formato oficial.',
  cveIssemym: 'La clave ISSEMyM debe tener de 1 a 7 dígitos.',
  email: 'Ingresa un correo válido, por ejemplo nombre@dominio.com.',
  confirmarEmail: 'Ingresa un correo válido, por ejemplo nombre@dominio.com.',
};

@Component({
  selector: 'app-registro',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, AccesoLayout, Ayuda, SearchableSelect],
  templateUrl: './registro.html',
  styleUrl: './registro.scss',
})
export class Registro {
  private readonly fb = inject(FormBuilder);
  private readonly registroService = inject(RegistroService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly datosPersonales: CampoTexto[] = [
    {
      campo: 'curp',
      etiqueta: 'CURP',
      placeholder: 'ABCD800101HMCRRS09',
      maxlength: 18,
      span: 6,
      mayusculas: true,
    },
    {
      campo: 'rfc',
      etiqueta: 'RFC',
      placeholder: 'ABCD800101',
      maxlength: 10,
      span: 4,
      mayusculas: true,
    },
    {
      campo: 'homoclave',
      etiqueta: 'Homoclave',
      placeholder: 'XX0',
      maxlength: 3,
      span: 2,
      mayusculas: true,
    },
    {
      campo: 'nombre',
      etiqueta: 'Nombre(s)',
      placeholder: 'Nombre',
      maxlength: 191,
      span: 3,
    },
    {
      campo: 'primerApellido',
      etiqueta: 'Primer apellido',
      placeholder: 'Apellido',
      maxlength: 191,
      span: 3,
    },
    {
      campo: 'segundoApellido',
      etiqueta: 'Segundo apellido (opcional)',
      placeholder: 'Apellido',
      maxlength: 191,
      span: 3,
    },
    {
      campo: 'cveIssemym',
      etiqueta: 'Clave ISSEMyM',
      placeholder: '1234567',
      maxlength: 7,
      span: 3,
    },
  ];

  protected readonly correos: CampoTexto[] = [
    {
      campo: 'email',
      etiqueta: 'Correo electrónico personal',
      placeholder: 'correo@ejemplo.com',
      maxlength: 191,
      span: 3,
      tipo: 'email',
    },
    {
      campo: 'confirmarEmail',
      etiqueta: 'Confirmar correo electrónico',
      placeholder: 'correo@ejemplo.com',
      maxlength: 191,
      span: 3,
      tipo: 'email',
    },
  ];

  protected readonly form = this.fb.nonNullable.group({
    rfc: ['', [Validators.required, Validators.pattern(RFC)]],
    homoclave: ['', [Validators.required, Validators.pattern(HOMOCLAVE)]],
    curp: ['', [Validators.required, Validators.pattern(CURP_REGISTRO)]],
    nombre: ['', [Validators.required, noVacio, Validators.maxLength(191), sinEtiquetas]],
    primerApellido: ['', [Validators.required, noVacio, Validators.maxLength(191), sinEtiquetas]],
    segundoApellido: ['', [Validators.maxLength(191), sinEtiquetas]],
    cveIssemym: ['', [Validators.required, Validators.pattern(CVE_ISSEMYM)]],
    tipoDependencia: [null as number | null, Validators.required],
    tipoDireccion: [null as number | null, Validators.required],
    tipoDepartamento: [null as number | null, Validators.required],
    email: ['', [Validators.required, Validators.pattern(EMAIL), Validators.maxLength(191)]],
    confirmarEmail: ['', [Validators.required, coincideCon('email')]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
    confirmarPassword: ['', [Validators.required, coincideCon('password')]],
    aceptaAviso: [false, Validators.requiredTrue],
  });

  protected readonly dependencias = signal<OpcionCatalogo[]>([]);
  protected readonly direcciones = signal<OpcionCatalogo[]>([]);
  protected readonly departamentos = signal<OpcionCatalogo[]>([]);

  protected readonly showPassword = signal(false);
  protected readonly loading = signal(false);
  protected readonly shake = signal(false);
  protected readonly authMessage = signal('');
  /** Apartado desplegado (acordeón): solo uno abierto a la vez. */
  protected readonly abierto = signal<Apartado | null>('personales');
  /** Cambia con cada edición del formulario para recalcular resúmenes. */
  private readonly valores = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  private shakeTimer?: ReturnType<typeof setTimeout>;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  /** En escritorio los dos apartados van a la vista y sus cabeceras no se accionan. */
  protected readonly escritorio = signal(false);

  constructor() {
    const media = window.matchMedia?.('(min-width: 1001px)');
    if (media) {
      this.escritorio.set(media.matches);
      const cambiar = () => this.escritorio.set(media.matches);
      media.addEventListener('change', cambiar);
      this.destroyRef.onDestroy(() => media.removeEventListener('change', cambiar));
    }

    this.registroService
      .dependencias()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (lista) => this.dependencias.set(lista),
        error: (err) => this.toast.errorHttp(err, 'No se pudieron cargar las adscripciones.'),
      });

    const { tipoDependencia, tipoDireccion, tipoDepartamento } = this.form.controls;

    // Cascada Adscripción → Dirección → Departamento: al cambiar el padre se limpian los hijos.
    tipoDependencia.valueChanges
      .pipe(
        tap(() => {
          tipoDireccion.reset(null);
          this.direcciones.set([]);
        }),
        switchMap((id) => this.cargar(id, (v) => this.registroService.direcciones(v))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((lista) => this.direcciones.set(lista));

    tipoDireccion.valueChanges
      .pipe(
        tap(() => {
          tipoDepartamento.reset(null);
          this.departamentos.set([]);
        }),
        switchMap((id) => this.cargar(id, (v) => this.registroService.departamentos(v))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((lista) => this.departamentos.set(lista));

    // La confirmación se vuelve a validar cuando cambia el campo original.
    const { email, confirmarEmail, password, confirmarPassword } = this.form.controls;
    email.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => confirmarEmail.updateValueAndValidity({ emitEvent: false }));
    password.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => confirmarPassword.updateValueAndValidity({ emitEvent: false }));
  }

  private cargar(
    id: number | null,
    consulta: (id: number) => ReturnType<RegistroService['direcciones']>,
  ) {
    if (id === null) return of<OpcionCatalogo[]>([]);
    return consulta(id).pipe(
      catchError((err) => {
        this.toast.errorHttp(err, 'No se pudieron cargar las opciones.');
        return of<OpcionCatalogo[]>([]);
      }),
    );
  }

  protected invalido(campo: Campo): boolean {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  /** Mensaje de error del campo (vacío si no hay que mostrarlo). */
  protected error(campo: Campo, etiqueta: string): string {
    const c = this.form.controls[campo];
    if (!this.invalido(campo)) return '';
    if (c.hasError('required') || c.hasError('requiredTrue')) {
      if (campo === 'aceptaAviso') return 'Debes aceptar el aviso de privacidad.';
      if (campo === 'tipoDependencia') return 'Selecciona tu adscripción.';
      if (campo === 'tipoDireccion') return 'Selecciona tu dirección.';
      if (campo === 'tipoDepartamento') return 'Selecciona tu departamento.';
      return `${etiqueta} es obligatorio.`;
    }
    if (c.hasError('sinEtiquetas')) return MENSAJE_SIN_ETIQUETAS;
    if (c.hasError('coincide')) {
      return campo === 'confirmarEmail'
        ? 'Los correos no coinciden.'
        : 'Las contraseñas no coinciden.';
    }
    if (c.hasError('minlength')) return 'La contraseña debe tener al menos 8 caracteres.';
    if (c.hasError('maxlength')) return 'El texto es demasiado largo.';
    if (c.hasError('pattern')) {
      // Un nombre en blanco (solo espacios) falla el patrón de noVacio.
      return MENSAJES_FORMATO[campo] ?? `${etiqueta} es obligatorio.`;
    }
    return 'El valor no es válido.';
  }

  /** RFC, homoclave y CURP se muestran en mayúsculas mientras se escriben. */
  protected alEscribir(evento: Event, c: CampoTexto): void {
    if (!c.mayusculas) return;
    const campo = evento.target as HTMLInputElement;
    const valor = campo.value.toUpperCase();
    this.form.controls[c.campo].setValue(valor);
    campo.value = valor;
    // Como en SIMCG: el RFC de persona física suele ser el inicio de la CURP; se sugiere.
    const { rfc } = this.form.controls;
    if (c.campo === 'curp' && CURP_REGISTRO.test(valor) && !rfc.value) {
      rfc.setValue(valor.slice(0, 10));
    }
  }

  protected readonly personalesCompleto = computed(() => {
    this.valores();
    return CAMPOS_PERSONALES.every((c) => this.form.controls[c].valid);
  });

  protected readonly adscripcionCompleto = computed(() => {
    this.valores();
    return CAMPOS_ADSCRIPCION.every((c) => this.form.controls[c].valid);
  });

  /** Lo capturado, para verlo con el apartado cerrado. */
  protected readonly personalesResumen = computed(() => {
    const v = this.valores();
    if (!this.personalesCompleto()) return '';
    return `${v.rfc}${v.homoclave} · ${[v.nombre, v.primerApellido, v.segundoApellido].filter(Boolean).join(' ')}`;
  });

  protected readonly adscripcionResumen = computed(() => {
    const v = this.valores();
    if (!this.adscripcionCompleto()) return '';
    return v.email ?? '';
  });

  /**
   * Revisa la CURP contra nombre y apellidos (reglas de RENAPO, como en SIMCG). Es solo un
   * aviso: algunos registros antiguos del padrón no cuadran y aun así deben poder registrarse.
   */
  protected readonly avisoCurp = computed(() => {
    const v = this.valores();
    const curp = v.curp ?? '';
    const nombre = (v.nombre ?? '').trim();
    const primerApellido = (v.primerApellido ?? '').trim();
    if (!CURP_REGISTRO.test(curp) || !nombre || !primerApellido) return '';
    const r = validarCurpContraDatos({
      curp,
      nombre,
      primerApellido,
      segundoApellido: v.segundoApellido,
    });
    return r.ok ? '' : `Revisa tu CURP o tu nombre: ${r.diferencias.join('. ')}.`;
  });

  protected alternar(apartado: Apartado): void {
    this.abierto.update((a) => (a === apartado ? null : apartado));
  }

  /** Cierra datos personales y abre el siguiente apartado si todo está bien escrito. */
  protected continuar(): void {
    const campos = CAMPOS_PERSONALES.map((c) => this.form.controls[c]);
    campos.forEach((c) => c.markAsTouched());
    if (campos.some((c) => c.invalid)) return;
    this.abierto.set('adscripcion');
  }

  protected clearAuthError(): void {
    if (this.authMessage()) this.authMessage.set('');
  }

  protected togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  protected aceptarAviso(): void {
    this.form.controls.aceptaAviso.setValue(true);
    this.form.controls.aceptaAviso.markAsDirty();
  }

  /** Lleva al primer campo con error, ya desplegado su apartado. */
  private enfocarError(): void {
    afterNextRender(
      () =>
        this.host.nativeElement.querySelector<HTMLElement>('input[aria-invalid="true"]')?.focus(),
      { injector: this.injector },
    );
  }

  protected submit(): void {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      // Abre el apartado donde está el primer error.
      if (!this.personalesCompleto()) this.abierto.set('personales');
      else if (!this.adscripcionCompleto()) this.abierto.set('adscripcion');
      this.enfocarError();
      return;
    }

    const v = this.form.getRawValue();
    const datos: DatosRegistro = {
      rfc: v.rfc.trim(),
      homoclave: v.homoclave.trim(),
      curp: v.curp.trim(),
      nombre: v.nombre.trim(),
      primerApellido: v.primerApellido.trim(),
      segundoApellido: v.segundoApellido.trim() || undefined,
      cveIssemym: v.cveIssemym.trim(),
      tipoDependencia: v.tipoDependencia!,
      tipoDireccion: v.tipoDireccion!,
      tipoDepartamento: v.tipoDepartamento!,
      email: v.email.trim(),
      confirmarEmail: v.confirmarEmail.trim(),
      password: v.password,
      confirmarPassword: v.confirmarPassword,
      aceptaAviso: v.aceptaAviso,
    };

    this.loading.set(true);
    this.registroService.registrar(datos).subscribe({
      next: ({ mensaje }) => {
        this.loading.set(false);
        void this.router.navigateByUrl('/login', {
          state: { registro: { email: datos.email.toLowerCase(), mensaje } },
        });
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        const mensaje = err.error?.message;
        const texto =
          typeof mensaje === 'string'
            ? mensaje
            : Array.isArray(mensaje)
              ? mensaje.join(' ')
              : 'No se pudo completar el registro. Intenta de nuevo más tarde.';
        // Reinicia la animación en cada intento fallido.
        clearTimeout(this.shakeTimer);
        this.shake.set(false);
        this.authMessage.set('');
        setTimeout(() => {
          this.shake.set(true);
          this.authMessage.set(texto);
          this.shakeTimer = setTimeout(() => this.shake.set(false), 450);
        }, 30);
      },
    });
  }
}
