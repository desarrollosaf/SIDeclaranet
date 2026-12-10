import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { FormGroup } from '@angular/forms';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
import { DeclaracionesService } from '../../../core/services/declaraciones.service';
import { SeccionMenu, SeccionesService } from '../../../core/services/secciones.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmacionService } from '../../../shared/confirmacion/confirmacion.service';
import { DeclaracionEstado } from '../declaracion-estado';
import { Seccion } from './seccion';

const menu = (clave: string, extra: Partial<SeccionMenu> = {}): SeccionMenu => ({
  clave,
  nombre: clave,
  grupo: 'patrimonial',
  cardinalidad: 'unico',
  obligatoria: true,
  estado: 'pendiente',
  visible: true,
  disponible: true,
  ...extra,
});

describe('Seccion', () => {
  const api = {
    listar: vi.fn(),
    obtener: vi.fn(),
    catalogoDependiente: vi.fn(),
    guardarUnico: vi.fn(),
    marcarNinguno: vi.fn(),
    quitarNinguno: vi.fn(),
    baja: vi.fn(),
  };
  const declaraciones = { resumen: vi.fn() };

  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  const irA = (clave: string) => params.next(convertToParamMap({ clave }));

  const crear = (clave: string, editable: boolean, secciones: SeccionMenu[]) => {
    params = new BehaviorSubject(convertToParamMap({ clave }));
    declaraciones.resumen.mockReturnValue(of({ id: 5, tipoMovimientoId: 2, editable }));
    api.listar.mockReturnValue(of(secciones));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        DeclaracionEstado,
        { provide: SeccionesService, useValue: api },
        { provide: DeclaracionesService, useValue: declaraciones },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: params,
            snapshot: { paramMap: convertToParamMap({ clave }) },
          },
        },
      ],
    });
    TestBed.inject(DeclaracionEstado).iniciar(5);
    const fixture = TestBed.createComponent(Seccion);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // jsdom no implementa scrollIntoView.
    Element.prototype.scrollIntoView = vi.fn();
  });

  /** Miembros protegidos del componente que las pruebas necesitan. */
  interface Interno {
    form: () => FormGroup;
    guardarUnico: () => void;
    elegirNinguno: (ninguno: boolean) => Promise<void>;
    editar: (registro: Record<string, unknown>) => Promise<void>;
    registroEnEdicion: () => unknown;
    confirmarDescarte: () => boolean | Promise<boolean>;
    cancelarEdicion: () => Promise<void>;
    procesandoNinguno: () => boolean;
    guardando: () => boolean;
    datos: () => { clave: string } | null;
  }
  const interno = (fixture: { componentInstance: Seccion }) =>
    fixture.componentInstance as unknown as Interno;

  /** Simula lo que haría el usuario al teclear algo en el formulario. */
  const capturar = (form: FormGroup, campo: string, valor: unknown) => {
    form.controls[campo].setValue(valor);
    form.controls[campo].markAsDirty();
  };

  const preguntar = (respuesta: boolean) =>
    vi.spyOn(TestBed.inject(ConfirmacionService), 'confirmar').mockResolvedValue(respuesta);

  const datosLista = (registros: Record<string, unknown>[] = []) =>
    of({
      clave: 'participacion-empresas',
      editable: true,
      ninguno: false,
      registros,
      catalogos: {},
    });

  it('en solo lectura deshabilita los controles y no muestra el botón de guardar', () => {
    api.obtener.mockReturnValue(
      of({
        clave: 'domicilio',
        editable: false,
        ninguno: false,
        registros: [{ calle: 'REFORMA', entidadId: 15, municipioId: 3 }],
        catalogos: { entidades: [{ id: 15, nombre: 'MÉXICO' }] },
      }),
    );
    api.catalogoDependiente.mockReturnValue(of([{ id: 3, nombre: 'TOLUCA' }]));
    const fixture = crear('domicilio', false, [menu('domicilio')]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('button[type="submit"]')).toBeNull();
    const calle = el.querySelector<HTMLInputElement>('#campo-calle');
    expect(calle?.disabled).toBe(true);
    expect(calle?.value).toBe('REFORMA');
  });

  it('muestra «disponible pronto» si el menú la marca como no disponible', () => {
    const fixture = crear('empleo', true, [menu('empleo', { disponible: false })]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Esta sección estará disponible pronto',
    );
    expect(api.obtener).not.toHaveBeenCalled();
  });

  it('al cambiar la entidad recarga los municipios y limpia el municipio', () => {
    api.obtener.mockReturnValue(
      of({
        clave: 'domicilio',
        editable: true,
        ninguno: false,
        registros: [{ entidadId: 15, municipioId: 3 }],
        catalogos: {
          entidades: [
            { id: 15, nombre: 'MÉXICO' },
            { id: 9, nombre: 'CDMX' },
          ],
        },
      }),
    );
    api.catalogoDependiente.mockReturnValue(of([{ id: 3, nombre: 'TOLUCA' }]));
    const fixture = crear('domicilio', true, [menu('domicilio')]);
    fixture.detectChanges();

    expect(api.catalogoDependiente).toHaveBeenCalledWith('municipios', 15);
    const form = (
      fixture.componentInstance as unknown as { form: () => import('@angular/forms').FormGroup }
    ).form();
    expect(form.controls['municipioId'].value).toBe(3);

    form.controls['entidadId'].setValue(9);
    expect(api.catalogoDependiente).toHaveBeenLastCalledWith('municipios', 9);
    expect(form.controls['municipioId'].value).toBeNull();
  });

  it('muestra «Sección anterior» y «Siguiente sección» según el orden visible', () => {
    api.obtener.mockReturnValue(
      of({ clave: 'domicilio', editable: true, ninguno: false, registros: [], catalogos: {} }),
    );
    const fixture = crear('domicilio', true, [
      menu('datos-generales'),
      menu('domicilio'),
      menu('empleo', { disponible: false }),
    ]);
    fixture.detectChanges();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Sección anterior');
    const enlaces = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>(
        'a.navegacion__atras',
      ),
    );
    expect(enlaces.some((a) => a.getAttribute('href')?.endsWith('/datos-generales'))).toBe(true);
  });

  it('la primera sección no tiene botón de sección anterior', () => {
    api.obtener.mockReturnValue(
      of({
        clave: 'datos-generales',
        editable: true,
        ninguno: false,
        registros: [],
        catalogos: {},
      }),
    );
    const fixture = crear('datos-generales', true, [menu('datos-generales'), menu('domicilio')]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Sección anterior');
  });

  it('sin información capturada abre directo el formulario', () => {
    api.obtener.mockReturnValue(
      of({ clave: 'domicilio', editable: true, ninguno: false, registros: [], catalogos: {} }),
    );
    const fixture = crear('domicilio', true, [menu('datos-generales'), menu('domicilio')]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('form')).not.toBeNull();
  });

  describe('diseño de navegación y avisos', () => {
    const listaFx = (
      ninguno: boolean,
      secciones = ['participacion-empresas'],
      registros: Record<string, unknown>[] = [],
      editable = true,
    ) => {
      api.obtener.mockReturnValue(
        of({
          clave: 'participacion-empresas',
          editable,
          ninguno,
          registros,
          catalogos: {},
        }),
      );
      const fixture = crear(
        'participacion-empresas',
        editable,
        secciones.map((c) => menu(c, { cardinalidad: 'multiple' })),
      );
      fixture.detectChanges();
      return fixture;
    };
    const lista = (...args: Parameters<typeof listaFx>) =>
      listaFx(...args).nativeElement as HTMLElement;
    const opciones = (el: HTMLElement) =>
      Array.from(el.querySelectorAll<HTMLButtonElement>('.eleccion .pastilla__opcion'));

    it('con «No» muestra el renglón verde y sin «No» no', () => {
      const con = lista(true);
      expect(con.querySelector('.sin-informacion[role="status"]')?.textContent).toContain(
        'Sección marcada sin información.',
      );
      TestBed.resetTestingModule();
      const sin = lista(false);
      expect(sin.querySelector('.sin-informacion')).toBeNull();
    });

    it('lista sin respuesta: nada elegido, sin formulario ni aviso, con la instrucción de elegir', () => {
      const el = lista(false);
      expect(opciones(el).map((b) => b.getAttribute('aria-checked'))).toEqual(['false', 'false']);
      expect(el.querySelector('.eleccion__pista')?.textContent).toContain(
        'Elige una opción para continuar.',
      );
      expect(el.querySelector('#captura')).toBeNull();
      expect(el.querySelector('.aviso-texto')).toBeNull();
      expect(el.querySelector('.sin-informacion')).toBeNull();
      expect(el.textContent).toContain('Deberá señalar la información de CADA UNA');
    });

    it('clic en «Sí» sin respuesta abre el formulario y el aviso, sin llamar a la API', async () => {
      const fixture = listaFx(false);
      const el = fixture.nativeElement as HTMLElement;
      opciones(el)[0].click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(api.quitarNinguno).not.toHaveBeenCalled();
      expect(api.marcarNinguno).not.toHaveBeenCalled();
      expect(opciones(el)[0].getAttribute('aria-checked')).toBe('true');
      expect(el.querySelector('#captura')).not.toBeNull();
      expect(el.querySelector('.eleccion__pista')).toBeNull();
      const aviso = el.querySelector('.aviso-texto[role="note"]');
      expect(aviso?.textContent).toContain('Todos los datos de la participación en empresas');
      expect(aviso?.closest('.eleccion')).toBeNull();
    });

    it('con registros vigentes es «Sí»', () => {
      const el = lista(false, ['participacion-empresas'], [{ id: 3, nombreEmpresa: 'UNA' }]);
      expect(opciones(el).map((b) => b.getAttribute('aria-checked'))).toEqual(['true', 'false']);
      expect(el.querySelector('#captura')).not.toBeNull();
    });

    it('desde «No», «Sí» quita la marca por la API y queda en «Sí» con el formulario', async () => {
      api.quitarNinguno.mockReturnValue(of({}));
      const fixture = listaFx(true);
      const el = fixture.nativeElement as HTMLElement;
      api.obtener.mockReturnValue(
        of({
          clave: 'participacion-empresas',
          editable: true,
          ninguno: false,
          registros: [],
          catalogos: {},
        }),
      );
      opciones(el)[0].click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(api.quitarNinguno).toHaveBeenCalled();
      expect(opciones(el)[0].getAttribute('aria-checked')).toBe('true');
      expect(el.querySelector('#captura')).not.toBeNull();
    });

    it('en solo lectura sin respuesta: sin opción, deshabilitada y sin el texto de elegir', () => {
      const el = lista(false, ['participacion-empresas'], [], false);
      expect(opciones(el).every((b) => b.disabled)).toBe(true);
      expect(opciones(el).map((b) => b.getAttribute('aria-checked'))).toEqual(['false', 'false']);
      expect(el.querySelector('.eleccion__pista')).toBeNull();
    });

    it('«Siguiente sección» apagado en lista: avisa en vez de navegar', () => {
      const fixture = listaFx(false, ['participacion-empresas', 'empleo']);
      const el = fixture.nativeElement as HTMLElement;
      const info = vi.spyOn(TestBed.inject(ToastService), 'info');
      const boton = el.querySelector<HTMLButtonElement>('.navegacion .btn');
      expect(boton?.getAttribute('aria-disabled')).toBe('true');
      boton?.click();
      expect(info).toHaveBeenLastCalledWith('Elige «Sí» o «No» para continuar.');

      opciones(el)[0].click();
      fixture.detectChanges();
      el.querySelector<HTMLButtonElement>('.navegacion .btn')?.click();
      expect(info).toHaveBeenLastCalledWith('Guarda al menos un registro o elige «No».');
    });

    it('con «No» o con registros «Siguiente» es un enlace libre', () => {
      const con = lista(true, ['participacion-empresas', 'empleo']);
      expect(con.querySelector('a.btn.btn--primary')).not.toBeNull();
    });

    it('en lista con «No» no sale ningún aviso', () => {
      const el = lista(true);
      expect(el.querySelector('.aviso-texto')).toBeNull();
      expect(el.textContent).not.toContain('Los datos resaltados no serán públicos');
    });

    it('en sección única sale el aviso completo y sin caja', () => {
      api.obtener.mockReturnValue(
        of({ clave: 'empleo', editable: true, ninguno: false, registros: [], catalogos: {} }),
      );
      const fixture = crear('empleo', true, [menu('empleo')]);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('.aviso-texto')?.textContent).toContain('no serán públicos');
      expect(el.querySelector('.aviso:not(.aviso--error)')).toBeNull();
    });

    it('sin sección anterior solo sale el botón de la derecha', () => {
      const el = lista(false, ['participacion-empresas', 'empleo']);
      expect(el.querySelector('.navegacion__atras')).toBeNull();
      expect(el.querySelector('.navegacion .btn')?.textContent).toContain('Siguiente sección');
    });

    it('con sección anterior salen ambos extremos', () => {
      const el = lista(false, ['datos-generales', 'participacion-empresas', 'empleo']);
      expect(el.querySelector('.navegacion__atras')?.textContent).toContain('Sección anterior');
      expect(el.querySelector('.navegacion .btn')?.textContent).toContain('Siguiente sección');
    });

    it('en sección única editable el submit dice «Guardar y continuar»', () => {
      api.obtener.mockReturnValue(
        of({ clave: 'domicilio', editable: true, ninguno: false, registros: [], catalogos: {} }),
      );
      const fixture = crear('domicilio', true, [menu('domicilio')]);
      fixture.detectChanges();
      expect(
        (fixture.nativeElement as HTMLElement).querySelector('button[type="submit"]')?.textContent,
      ).toContain('Guardar y continuar');
    });
  });

  describe('en pantalla', () => {
    it('deja la descripción, sin «Nuevo registro» y con el aviso completo', () => {
      api.obtener.mockReturnValue(datosLista());
      const fixture = crear('participacion-empresas', true, [
        menu('participacion-empresas', { cardinalidad: 'multiple' }),
      ]);
      fixture.detectChanges();
      (fixture.nativeElement as HTMLElement)
        .querySelector<HTMLButtonElement>('.eleccion .pastilla__opcion')
        ?.click();
      fixture.detectChanges();
      const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(texto).toContain('Deberá señalar la información de CADA UNA');
      expect(texto).not.toContain('Nuevo registro');
      expect(texto).not.toContain('Agrega al menos un registro');
      expect(texto).toContain('Todos los datos de la participación en empresas');
      expect(texto).toContain('Últimos dos años');
    });
  });

  describe('cambios sin guardar', () => {
    const abrirUnica = () => {
      api.obtener.mockReturnValue(
        of({ clave: 'domicilio', editable: true, ninguno: false, registros: [], catalogos: {} }),
      );
      const fixture = crear('domicilio', true, [menu('domicilio')]);
      fixture.detectChanges();
      return fixture;
    };

    it('sin cambios deja pasar sin preguntar', () => {
      const fixture = abrirUnica();
      const confirmar = preguntar(false);
      expect(interno(fixture).confirmarDescarte()).toBe(true);
      expect(confirmar).not.toHaveBeenCalled();
    });

    it('con cambios pregunta; cancelar conserva y descartar deja pasar', async () => {
      const fixture = abrirUnica();
      const form = interno(fixture).form();
      capturar(form, 'calle', 'REFORMA');

      const confirmar = preguntar(false);
      expect(await interno(fixture).confirmarDescarte()).toBe(false);
      expect(confirmar).toHaveBeenCalledWith(
        expect.objectContaining({ titulo: 'Cambios sin guardar', textoConfirmar: 'Descartar' }),
      );
      expect(form.dirty).toBe(true);
      expect(form.controls['calle'].value).toBe('REFORMA');

      confirmar.mockResolvedValue(true);
      expect(await interno(fixture).confirmarDescarte()).toBe(true);
      // Aceptar no borra nada: si la acción no se completa (p. ej. se cancela la baja), vuelve a avisar.
      expect(form.dirty).toBe(true);
    });

    it('en solo lectura nunca pregunta', () => {
      api.obtener.mockReturnValue(
        of({ clave: 'domicilio', editable: false, ninguno: false, registros: [], catalogos: {} }),
      );
      const fixture = crear('domicilio', false, [menu('domicilio')]);
      fixture.detectChanges();
      interno(fixture).form().markAsDirty();
      expect(interno(fixture).confirmarDescarte()).toBe(true);
    });

    it('guardar con éxito navega sin preguntar después', async () => {
      const fixture = abrirUnica();
      const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      api.guardarUnico.mockReturnValue(of({}));
      const form = interno(fixture).form();
      for (const c of Object.values(form.controls)) {
        c.clearValidators();
        c.updateValueAndValidity();
      }
      capturar(form, 'calle', 'REFORMA');

      interno(fixture).guardarUnico();

      expect(api.guardarUnico).toHaveBeenCalled();
      expect(navegar).toHaveBeenCalled();
      expect(form.dirty).toBe(false);
      const confirmar = preguntar(false);
      expect(interno(fixture).confirmarDescarte()).toBe(true);
      expect(confirmar).not.toHaveBeenCalled();
    });

    it('si guardar falla, el formulario sigue con cambios', () => {
      const fixture = abrirUnica();
      const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      api.guardarUnico.mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 500, error: {} })),
      );
      const form = interno(fixture).form();
      for (const c of Object.values(form.controls)) {
        c.clearValidators();
        c.updateValueAndValidity();
      }
      capturar(form, 'calle', 'REFORMA');

      interno(fixture).guardarUnico();

      expect(navegar).not.toHaveBeenCalled();
      expect(form.dirty).toBe(true);
    });

    it('«No» con cambios y cancelado no marca Ninguno', async () => {
      api.obtener.mockReturnValue(datosLista());
      const fixture = crear('participacion-empresas', true, [
        menu('participacion-empresas', { cardinalidad: 'multiple' }),
      ]);
      fixture.detectChanges();
      capturar(interno(fixture).form(), 'nombreEmpresa', 'EMPRESA DE PRUEBA');
      preguntar(false);

      await interno(fixture).elegirNinguno(true);

      expect(api.marcarNinguno).not.toHaveBeenCalled();
      expect(interno(fixture).form().controls['nombreEmpresa'].value).toBe('EMPRESA DE PRUEBA');
    });

    it('«No» con cambios y descartado marca Ninguno', async () => {
      api.obtener.mockReturnValue(datosLista());
      api.marcarNinguno.mockReturnValue(of({}));
      const fixture = crear('participacion-empresas', true, [
        menu('participacion-empresas', { cardinalidad: 'multiple' }),
      ]);
      fixture.detectChanges();
      capturar(interno(fixture).form(), 'nombreEmpresa', 'EMPRESA DE PRUEBA');
      preguntar(true);

      await interno(fixture).elegirNinguno(true);

      expect(api.marcarNinguno).toHaveBeenCalled();
    });

    it('editar con cambios y cancelado conserva lo capturado', async () => {
      const registro = { id: 7, nombreEmpresa: 'OTRA EMPRESA' };
      api.obtener.mockReturnValue(datosLista([registro]));
      const fixture = crear('participacion-empresas', true, [
        menu('participacion-empresas', { cardinalidad: 'multiple' }),
      ]);
      fixture.detectChanges();
      const form = interno(fixture).form();
      capturar(form, 'nombreEmpresa', 'EMPRESA DE PRUEBA');
      preguntar(false);

      await interno(fixture).editar(registro);

      expect(interno(fixture).registroEnEdicion()).toBeNull();
      expect(form.controls['nombreEmpresa'].value).toBe('EMPRESA DE PRUEBA');
    });

    it('editar sin cambios pasa el registro al formulario sin preguntar', async () => {
      const registro = { id: 7, nombreEmpresa: 'OTRA EMPRESA' };
      api.obtener.mockReturnValue(datosLista([registro]));
      const fixture = crear('participacion-empresas', true, [
        menu('participacion-empresas', { cardinalidad: 'multiple' }),
      ]);
      fixture.detectChanges();
      const confirmar = preguntar(false);

      await interno(fixture).editar(registro);

      expect(confirmar).not.toHaveBeenCalled();
      expect(interno(fixture).registroEnEdicion()).toBe(registro);
    });
  });

  describe('menú, secciones dejadas y avisos', () => {
    const esperar = async () => {
      await new Promise((r) => setTimeout(r));
      await new Promise((r) => setTimeout(r));
    };
    const vacio = (clave: string, extra: Record<string, unknown> = {}) => ({
      clave,
      editable: true,
      ninguno: false,
      registros: [],
      catalogos: {},
      ...extra,
    });
    const quitarObligatorios = (form: FormGroup) => {
      for (const c of Object.values(form.controls)) {
        c.clearValidators();
        c.updateValueAndValidity();
      }
    };

    it('recargar el menú no vuelve a pedir la sección ni cambia el formulario', () => {
      api.obtener.mockReturnValue(of(vacio('domicilio')));
      const fixture = crear('domicilio', true, [menu('domicilio')]);
      fixture.detectChanges();
      const form = interno(fixture).form();
      capturar(form, 'calle', 'REFORMA');

      api.listar.mockReturnValue(of([menu('domicilio', { estado: 'capturada' })]));
      TestBed.inject(DeclaracionEstado).recargarSecciones();
      fixture.detectChanges();

      expect(api.obtener).toHaveBeenCalledTimes(1);
      expect(interno(fixture).form()).toBe(form);
      expect(form.controls['calle'].value).toBe('REFORMA');
    });

    it('una respuesta tardía de la sección anterior se ignora', () => {
      const tardia = new Subject<unknown>();
      api.obtener.mockReturnValueOnce(tardia).mockReturnValue(of(vacio('datos-generales')));
      const fixture = crear('domicilio', true, [menu('domicilio'), menu('datos-generales')]);
      irA('datos-generales');
      fixture.detectChanges();
      tardia.next(vacio('domicilio'));
      fixture.detectChanges();

      expect(api.obtener).toHaveBeenCalledTimes(2);
      expect(interno(fixture).datos()?.clave).toBe('datos-generales');
    });

    it('«No» tardío de otra sección no recarga ni deja la bandera pegada', async () => {
      const tardia = new Subject<unknown>();
      api.marcarNinguno.mockReturnValue(tardia);
      api.obtener.mockImplementation((_id: number, clave: string) =>
        of(vacio(clave, { editable: true })),
      );
      const fixture = crear('participacion-empresas', true, [
        menu('participacion-empresas', { cardinalidad: 'multiple' }),
        menu('empleo'),
      ]);
      await interno(fixture).elegirNinguno(true);
      expect(interno(fixture).procesandoNinguno()).toBe(true);

      irA('empleo');
      fixture.detectChanges();
      expect(interno(fixture).procesandoNinguno()).toBe(false);
      const pedidas = api.obtener.mock.calls.length;
      tardia.next({});
      fixture.detectChanges();

      expect(api.obtener).toHaveBeenCalledTimes(pedidas);
      expect(interno(fixture).datos()?.clave).toBe('empleo');
    });

    it('guardar tardío no navega si el usuario ya se fue', () => {
      const tardia = new Subject<unknown>();
      api.guardarUnico.mockReturnValue(tardia);
      api.obtener.mockImplementation((_id: number, clave: string) => of(vacio(clave)));
      const fixture = crear('domicilio', true, [menu('domicilio'), menu('empleo')]);
      const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      const form = interno(fixture).form();
      quitarObligatorios(form);
      interno(fixture).guardarUnico();
      expect(interno(fixture).guardando()).toBe(true);

      irA('empleo');
      fixture.detectChanges();
      tardia.next({});
      tardia.complete();

      expect(navegar).not.toHaveBeenCalled();
      expect(interno(fixture).guardando()).toBe(false);
    });

    it('guardar tardío no navega ni pide la sección si el componente ya se destruyó', () => {
      const tardia = new Subject<unknown>();
      api.guardarUnico.mockReturnValue(tardia);
      api.obtener.mockReturnValue(of(vacio('domicilio')));
      const fixture = crear('domicilio', true, [menu('domicilio')]);
      const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      quitarObligatorios(interno(fixture).form());
      interno(fixture).guardarUnico();
      const pedidas = api.obtener.mock.calls.length;

      fixture.destroy();
      tardia.next({});

      expect(navegar).not.toHaveBeenCalled();
      expect(api.obtener).toHaveBeenCalledTimes(pedidas);
    });

    it('mientras guarda, el formulario no se puede editar (inert)', () => {
      api.obtener.mockReturnValue(of(vacio('domicilio')));
      api.guardarUnico.mockReturnValue(new Subject<unknown>());
      const fixture = crear('domicilio', true, [menu('domicilio')]);
      quitarObligatorios(interno(fixture).form());
      interno(fixture).guardarUnico();
      fixture.detectChanges();
      expect(
        (fixture.nativeElement as HTMLElement).querySelector('form')?.hasAttribute('inert'),
      ).toBe(true);
    });

    it('beforeunload avisa solo con cambios sin guardar', () => {
      api.obtener.mockReturnValue(of(vacio('domicilio')));
      const fixture = crear('domicilio', true, [menu('domicilio')]);
      const sin = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(sin);
      expect(sin.defaultPrevented).toBe(false);

      capturar(interno(fixture).form(), 'calle', 'REFORMA');
      const con = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(con);
      expect(con.defaultPrevented).toBe(true);
    });

    it('«Cancelar edición» pregunta cuando hay cambios', async () => {
      const registro = { id: 7, nombreEmpresa: 'OTRA EMPRESA' };
      api.obtener.mockReturnValue(datosLista([registro]));
      const fixture = crear('participacion-empresas', true, [
        menu('participacion-empresas', { cardinalidad: 'multiple' }),
      ]);
      await interno(fixture).editar(registro);
      capturar(interno(fixture).form(), 'nombreEmpresa', 'CAMBIADA');
      const confirmar = preguntar(false);

      await interno(fixture).cancelarEdicion();
      expect(confirmar).toHaveBeenCalled();
      expect(interno(fixture).registroEnEdicion()).toBe(registro);

      confirmar.mockResolvedValue(true);
      await interno(fixture).cancelarEdicion();
      expect(interno(fixture).registroEnEdicion()).toBeNull();
    });

    it('«No» con registros guardados explica y no llama a la API', async () => {
      api.obtener.mockReturnValue(datosLista([{ id: 7, nombreEmpresa: 'UNA EMPRESA' }]));
      const fixture = crear('participacion-empresas', true, [
        menu('participacion-empresas', { cardinalidad: 'multiple' }),
      ]);
      const info = vi.spyOn(TestBed.inject(ToastService), 'info');
      const botones = Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
          '.pastilla__opcion',
        ),
      );
      const no = botones[1];
      expect(no.getAttribute('aria-disabled')).toBe('true');
      expect(no.disabled).toBe(false);

      no.click();
      await esperar();

      expect(info).toHaveBeenCalledWith(expect.stringContaining('primero dalos de baja'));
      expect(api.marcarNinguno).not.toHaveBeenCalled();
      expect(api.obtener).toHaveBeenCalledTimes(1);
    });

    describe('pregunta sin respuesta inicial', () => {
      const abrirSin = (editable: boolean, registros: Record<string, unknown>[] = []) => {
        api.obtener.mockReturnValue(of(vacio('fue-servidor-publico', { editable, registros })));
        const fixture = crear('fue-servidor-publico', editable, [menu('fue-servidor-publico')]);
        fixture.detectChanges();
        return { fixture, form: interno(fixture).form(), el: fixture.nativeElement as HTMLElement };
      };
      const textosSi = ['Capturar cantidades libres', 'no serán públicos'];

      it('sin respuesta no hay opción elegida, ni detalle, ni textos', () => {
        const { fixture, form, el } = abrirSin(true);
        expect(form.controls['fueServidorPublico'].value).toBeNull();
        expect(form.dirty).toBe(false);
        expect(interno(fixture).confirmarDescarte()).toBe(true);
        const radios = el.querySelectorAll<HTMLInputElement>('.eleccion input[type="radio"]');
        expect(Array.from(radios).some((r) => r.checked)).toBe(false);
        expect(el.querySelector('.eleccion__pista')?.textContent).toContain(
          'Elige una opción para continuar.',
        );
        expect(el.querySelector('#campo-remuneracionNeta')).toBeNull();
        for (const t of textosSi) expect(el.textContent).not.toContain(t);
        expect(el.querySelector('.aviso-texto')).toBeNull();
        expect(el.querySelector('button[type="submit"]')?.classList).toContain('btn--incompleto');
      });

      it('con «Sí» aparecen el detalle y los textos', () => {
        const { fixture, form, el } = abrirSin(true);
        form.controls['fueServidorPublico'].setValue(1);
        fixture.detectChanges();
        expect(el.querySelector('.eleccion__pista')).toBeNull();
        expect(el.querySelector('#campo-remuneracionNeta')).not.toBeNull();
        for (const t of textosSi) expect(el.textContent).toContain(t);
        expect(el.querySelector('.aviso-texto[role="note"]')).not.toBeNull();
      });

      it('con «No» guardado queda en «No» y sin textos', () => {
        const { el, form } = abrirSin(true, [{ id: 1, fueServidorPublico: 0 }]);
        expect(form.controls['fueServidorPublico'].value).toBe(0);
        const radios = el.querySelectorAll<HTMLInputElement>('.eleccion input[type="radio"]');
        expect(radios[1].checked).toBe(true);
        for (const t of textosSi) expect(el.textContent).not.toContain(t);
        expect(el.querySelector('.eleccion__pista')).toBeNull();
      });

      it('en solo lectura sin respuesta no preselecciona ni muestra el texto de elegir', () => {
        const { form, el } = abrirSin(false);
        expect(form.controls['fueServidorPublico'].value).toBeNull();
        expect(el.querySelector('.eleccion__pista')).toBeNull();
      });
    });

    describe('radio SÍ/NO con datos capturados', () => {
      const abrir = () => {
        api.obtener.mockReturnValue(of(vacio('fue-servidor-publico')));
        const fixture = crear('fue-servidor-publico', true, [menu('fue-servidor-publico')]);
        fixture.detectChanges();
        const form = interno(fixture).form();
        form.controls['fueServidorPublico'].setValue(1);
        fixture.detectChanges();
        const radios = () =>
          Array.from(
            (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>(
              'input[type="radio"]',
            ),
          );
        return { fixture, form, radios };
      };

      it('cancelar conserva la selección y los datos', async () => {
        const { fixture, form, radios } = abrir();
        capturar(form, 'remuneracionNeta', '1500');
        const confirmar = preguntar(false);

        radios()[1].click();
        await esperar();
        fixture.detectChanges();

        expect(confirmar).toHaveBeenCalledWith(
          expect.objectContaining({
            titulo: 'Cambiar a «No»',
            textoConfirmar: 'Cambiar a No',
            textoCancelar: 'Conservar',
          }),
        );
        expect(form.controls['fueServidorPublico'].value).toBe(1);
        expect(form.controls['remuneracionNeta'].value).toBe('1500');
        expect(radios()[0].checked).toBe(true);
      });

      it('aceptar cambia a «No» y limpia lo capturado', async () => {
        const { fixture, form, radios } = abrir();
        capturar(form, 'remuneracionNeta', '1500');
        preguntar(true);

        radios()[1].click();
        await esperar();
        fixture.detectChanges();

        expect(form.controls['fueServidorPublico'].value).toBe(0);
        expect(form.controls['remuneracionNeta'].value).toBeNull();
        expect(radios()[1].checked).toBe(true);
      });

      it('sin datos capturados no pregunta', async () => {
        const { fixture, form, radios } = abrir();
        const confirmar = preguntar(false);

        radios()[1].click();
        await esperar();
        fixture.detectChanges();

        expect(confirmar).not.toHaveBeenCalled();
        expect(form.controls['fueServidorPublico'].value).toBe(0);
      });
    });
  });
});
