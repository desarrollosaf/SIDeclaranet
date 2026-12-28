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
import { MENSAJE_RFC_FISICA, MENSAJE_RFC_MORAL } from '../secciones/patrones';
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
    agregar: vi.fn(),
    actualizar: vi.fn(),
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
    guardarRegistro: () => void;
    elegirNinguno: (ninguno: boolean) => Promise<void>;
    editar: (registro: Record<string, unknown>) => Promise<void>;
    registroEnEdicion: () => unknown;
    confirmarDescarte: () => boolean | Promise<boolean>;
    cancelarCaptura: () => Promise<void>;
    capturaAbierta: () => boolean;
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
    expect(texto).toContain('Ir a la sección anterior');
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
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain(
      'Ir a la sección anterior',
    );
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
    const botonLeyenda = (el: HTMLElement, texto: 'Agregar' | 'Ninguno') =>
      Array.from(el.querySelectorAll<HTMLButtonElement>('.leyendas__opcion')).find(
        (b) => b.querySelector('.leyendas__etiqueta')?.textContent?.trim() === texto,
      );

    it('con «Ninguno» ese renglón queda marcado como seleccionado', () => {
      const con = lista(true);
      const elegido = con.querySelector('.leyendas__opcion--elegida');
      expect(elegido?.textContent).toContain('No se registró información en este apartado.');
      expect(elegido?.textContent).toContain('Seleccionado');
      expect(elegido?.getAttribute('aria-pressed')).toBe('true');
      expect(botonLeyenda(con, 'Agregar')).toBeDefined();
      TestBed.resetTestingModule();
      const sin = lista(false);
      expect(sin.querySelector('.leyendas__opcion--elegida')).toBeNull();
    });

    it('lista sin respuesta: renglones «Agregar» y «Ninguno», sin formulario', () => {
      const el = lista(false);
      expect(botonLeyenda(el, 'Agregar')?.textContent).toContain(
        'Seleccione si desea registrar información de participación en empresas.',
      );
      expect(botonLeyenda(el, 'Ninguno')?.textContent).toContain(
        'Seleccione si no tiene participación en empresas, sociedades o asociaciones.',
      );
      expect(el.querySelector('.leyendas')?.textContent).not.toContain('pulse');
      expect(botonLeyenda(el, 'Agregar')).toBeDefined();
      expect(botonLeyenda(el, 'Ninguno')).toBeDefined();
      expect(el.querySelector('.pastilla')).toBeNull();
      expect(el.querySelector('#captura')).toBeNull();
      expect(el.querySelector('.aviso-texto')).toBeNull();
      expect(el.textContent).toContain('Deberá señalar la información de CADA UNA');
    });

    it('«Agregar» sin respuesta abre el formulario y el aviso, sin llamar a la API', async () => {
      const fixture = listaFx(false);
      const el = fixture.nativeElement as HTMLElement;
      botonLeyenda(el, 'Agregar')!.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(api.quitarNinguno).not.toHaveBeenCalled();
      expect(api.marcarNinguno).not.toHaveBeenCalled();
      expect(el.querySelector('#captura')).not.toBeNull();
      const aviso = el.querySelector('.aviso-texto[role="note"]');
      expect(aviso?.textContent).toContain('Todos los datos de la participación en empresas');
    });

    it('«Ninguno» marca la sección por la API', async () => {
      api.marcarNinguno.mockReturnValue(of({}));
      const fixture = listaFx(false);
      botonLeyenda(fixture.nativeElement as HTMLElement, 'Ninguno')!.click();
      await fixture.whenStable();
      expect(api.marcarNinguno).toHaveBeenCalled();
    });

    it('con registros vigentes la leyenda solo ofrece «Agregar»', () => {
      const el = lista(false, ['participacion-empresas'], [{ id: 3, nombreEmpresa: 'UNA' }]);
      expect(el.querySelector('.leyendas')?.textContent).toContain(
        'de lo contrario, vaya al siguiente apartado.',
      );
      expect(botonLeyenda(el, 'Agregar')).toBeDefined();
      expect(botonLeyenda(el, 'Ninguno')).toBeUndefined();
      // Con registros el formulario queda cerrado hasta pulsar «Agregar».
      expect(el.querySelector('#captura')).toBeNull();
      expect(el.querySelector('.ficha')).not.toBeNull();
    });

    it('desde «Ninguno», «Agregar» quita la marca por la API y abre el formulario', async () => {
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
      botonLeyenda(el, 'Agregar')!.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(api.quitarNinguno).toHaveBeenCalled();
      expect(el.querySelector('#captura')).not.toBeNull();
    });

    it('en solo lectura no hay leyendas ni botones', () => {
      const el = lista(false, ['participacion-empresas'], [], false);
      expect(el.querySelector('.leyendas')).toBeNull();
      TestBed.resetTestingModule();
      const no = lista(true, ['participacion-empresas'], [], false);
      expect(no.querySelector('.sin-informacion')?.textContent).toContain(
        'No se registró información en este apartado.',
      );
    });

    it('«Siguiente sección» apagado en lista: avisa en vez de navegar', () => {
      const fixture = listaFx(false, ['participacion-empresas', 'empleo']);
      const el = fixture.nativeElement as HTMLElement;
      const info = vi.spyOn(TestBed.inject(ToastService), 'info');
      const boton = el.querySelector<HTMLButtonElement>('.navegacion .btn');
      expect(boton?.getAttribute('aria-disabled')).toBe('true');
      boton?.click();
      expect(info).toHaveBeenLastCalledWith('Pulsa «Agregar» o «Ninguno» para continuar.');

      botonLeyenda(el, 'Agregar')!.click();
      fixture.detectChanges();
      el.querySelector<HTMLButtonElement>('.navegacion .btn')?.click();
      expect(info).toHaveBeenLastCalledWith('Guarda al menos un registro o pulsa «Ninguno».');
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
        of({
          clave: 'datos-generales',
          editable: true,
          ninguno: false,
          registros: [],
          catalogos: {},
        }),
      );
      const fixture = crear('datos-generales', true, [menu('datos-generales')]);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('.aviso-texto')?.textContent).toContain('no serán públicos');
      expect(el.querySelector('.aviso:not(.aviso--error)')).toBeNull();
    });

    it('sin sección anterior solo sale el botón de la derecha', () => {
      const el = lista(false, ['participacion-empresas', 'empleo']);
      expect(el.querySelector('.navegacion__atras')).toBeNull();
      expect(el.querySelector('.navegacion .btn')?.textContent).toContain(
        'Ir a la siguiente sección',
      );
    });

    it('en la última sección salen «Ver declaración» y «Enviar declaración»', () => {
      const el = lista(false, ['datos-generales', 'participacion-empresas']);
      const texto = el.querySelector('.navegacion')?.textContent ?? '';
      expect(texto).toContain('Ir a la sección anterior');
      expect(texto).toContain('Ver declaración');
      expect(texto).toContain('Enviar declaración');
      expect(texto).not.toContain('Ir a la siguiente sección');
    });

    it('fuera de la última sección no salen «Ver» ni «Enviar»', () => {
      const el = lista(false, ['participacion-empresas', 'empleo']);
      expect(el.querySelector('app-fin-declaracion')).toBeNull();
    });

    it('con sección anterior salen ambos extremos', () => {
      const el = lista(false, ['datos-generales', 'participacion-empresas', 'empleo']);
      expect(el.querySelector('.navegacion__atras')?.textContent).toContain(
        'Ir a la sección anterior',
      );
      expect(el.querySelector('.navegacion .btn')?.textContent).toContain(
        'Ir a la siguiente sección',
      );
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
    it('al capturar oculta la descripción (como el viejo), sin «Nuevo registro» y con el aviso', () => {
      api.obtener.mockReturnValue(datosLista());
      const fixture = crear('participacion-empresas', true, [
        menu('participacion-empresas', { cardinalidad: 'multiple' }),
      ]);
      fixture.detectChanges();
      (fixture.nativeElement as HTMLElement)
        .querySelector<HTMLButtonElement>('.leyendas__opcion')
        ?.click();
      fixture.detectChanges();
      const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(texto).not.toContain('Deberá señalar la información de CADA UNA');
      expect(texto).not.toContain('Nuevo registro');
      expect(texto).not.toContain('Agrega al menos un registro');
      expect(texto).toContain('Todos los datos de la participación en empresas');
      expect(texto).toContain('Hasta los dos últimos años');
    });
  });

  describe('lista con fichas y formulario cerrado', () => {
    const registro = {
      id: 7,
      nombreEmpresa: 'EMPRESA UNO',
      tipoParticipacionId: 'ACCIONES',
      sectorProductivoId: '',
      partUbicacionId: 'TOLUCA',
    };
    const abrir = (registros: Record<string, unknown>[] = [registro]) => {
      api.obtener.mockReturnValue(datosLista(registros));
      const fixture = crear('participacion-empresas', true, [
        menu('participacion-empresas', { cardinalidad: 'multiple' }),
      ]);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const boton = (texto: string) =>
        Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find(
          (b) =>
            b.textContent?.trim() === texto ||
            b.getAttribute('aria-label') === texto ||
            b.querySelector('.leyendas__etiqueta')?.textContent?.trim() === texto,
        );
      return { fixture, el, boton };
    };
    const quitarObligatorios = (form: FormGroup) => {
      for (const c of Object.values(form.controls)) {
        c.clearValidators();
        c.updateValueAndValidity();
      }
    };

    it('muestra fichas con título y subtítulo, sin tabla', () => {
      const { el } = abrir();
      expect(el.querySelector('table')).toBeNull();
      expect(el.querySelector('.registros__titulo')?.textContent).toContain('Tus registros (1)');
      expect(el.querySelector('.ficha__titulo')?.textContent).toContain('EMPRESA UNO');
      expect(el.querySelector('.ficha__subtitulo')?.textContent?.trim()).toBe('ACCIONES · TOLUCA');
    });

    it('con registros el formulario está cerrado', () => {
      const { el } = abrir();
      expect(el.querySelector('#captura')).toBeNull();
      expect(el.querySelector('form')).toBeNull();
    });

    const registro2 = { ...registro, id: 8, nombreEmpresa: 'EMPRESA DOS' };
    const registro3 = { ...registro, id: 9, nombreEmpresa: 'EMPRESA TRES' };
    const tres = [registro, registro2, registro3];
    const enVistaLista = (el: HTMLElement) => {
      expect(el.querySelector('.leyendas')).not.toBeNull();
      expect(el.querySelectorAll('.ficha').length).toBeGreaterThan(0);
      expect(el.querySelector('.navegacion')).not.toBeNull();
      expect(el.querySelector('#captura')).toBeNull();
      expect(el.querySelector('.contexto')).toBeNull();
    };
    const enVistaRegistro = (el: HTMLElement) => {
      expect(el.querySelector('.leyendas')).toBeNull();
      expect(el.querySelector('.ficha')).toBeNull();
      expect(el.querySelector('.navegacion')).toBeNull();
      expect(el.querySelector('#captura')).not.toBeNull();
      expect(el.querySelector('.seccion__intro')).not.toBeNull();
    };
    const pulsar = async (
      fixture: { whenStable: () => Promise<unknown>; detectChanges: () => void },
      b?: HTMLButtonElement,
    ) => {
      b?.click();
      await fixture.whenStable();
      fixture.detectChanges();
    };

    it('«Agregar» abre la vista de registro limpia de alta', async () => {
      const { fixture, el, boton } = abrir();
      await pulsar(fixture, boton('Agregar'));
      enVistaRegistro(el);
      expect(el.querySelector('.contexto__texto')?.textContent?.trim()).toBe('Nuevo registro');
      expect(interno(fixture).registroEnEdicion()).toBeNull();
      expect(boton('Agregar')).toBeUndefined();
    });

    it('«Editar» abre el registro con sus datos y la posición en la barra', async () => {
      const { fixture, el, boton } = abrir(tres);
      const editar = el.querySelectorAll<HTMLButtonElement>('button[aria-label="Editar"]')[1];
      await pulsar(fixture, editar);
      enVistaRegistro(el);
      expect(el.querySelector('.contexto__texto')?.textContent?.trim()).toBe(
        'Editando 2 de 3: EMPRESA DOS',
      );
      expect(interno(fixture).form().controls['nombreEmpresa'].value).toBe('EMPRESA DOS');
      expect(boton('Volver a tus registros')).toBeDefined();
    });

    it('«Volver a tus registros» regresa a la lista', async () => {
      const { fixture, el, boton } = abrir(tres);
      await pulsar(fixture, boton('Editar'));
      enVistaRegistro(el);
      await pulsar(fixture, boton('Volver a tus registros'));
      enVistaLista(el);
      expect(el.querySelectorAll('.ficha').length).toBe(3);
    });

    it('«Cancelar» regresa a la lista', async () => {
      const { fixture, el, boton } = abrir();
      await pulsar(fixture, boton('Agregar'));
      await pulsar(fixture, boton('Cancelar'));
      enVistaLista(el);
      expect(boton('Agregar')).toBeDefined();
    });

    it('guardar con éxito regresa a la lista', () => {
      const { fixture, el } = abrir();
      return (async () => {
        await interno(fixture).editar(registro);
        fixture.detectChanges();
        enVistaRegistro(el);
        api.actualizar.mockReturnValue(of({}));
        quitarObligatorios(interno(fixture).form());
        interno(fixture).guardarRegistro();
        fixture.detectChanges();
        expect(api.actualizar).toHaveBeenCalled();
        expect(interno(fixture).capturaAbierta()).toBe(false);
        enVistaLista(el);
      })();
    });

    it('con «Agregar» y sin registros: se ocultan las leyendas y «Cancelar» regresa a ellas', async () => {
      const { fixture, el, boton } = abrir([]);
      await pulsar(fixture, boton('Agregar'));
      expect(el.querySelector('.leyendas')).toBeNull();
      expect(el.querySelector('#captura')).not.toBeNull();
      expect(el.querySelector('.navegacion')).not.toBeNull();
      expect(el.querySelector('.contexto')).toBeNull();
      await pulsar(fixture, boton('Cancelar'));
      expect(el.querySelector('#captura')).toBeNull();
      expect(el.querySelector('.leyendas')).not.toBeNull();
      expect(el.querySelector('.leyendas__opcion--elegida')).toBeNull();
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

    it('«Cancelar» pregunta cuando hay cambios', async () => {
      const registro = { id: 7, nombreEmpresa: 'OTRA EMPRESA' };
      api.obtener.mockReturnValue(datosLista([registro]));
      const fixture = crear('participacion-empresas', true, [
        menu('participacion-empresas', { cardinalidad: 'multiple' }),
      ]);
      await interno(fixture).editar(registro);
      capturar(interno(fixture).form(), 'nombreEmpresa', 'CAMBIADA');
      const confirmar = preguntar(false);

      await interno(fixture).cancelarCaptura();
      expect(confirmar).toHaveBeenCalled();
      expect(interno(fixture).registroEnEdicion()).toBe(registro);

      confirmar.mockResolvedValue(true);
      await interno(fixture).cancelarCaptura();
      expect(interno(fixture).registroEnEdicion()).toBeNull();
    });

    describe('servidor público año anterior: «No» por defecto, como el sistema anterior', () => {
      const abrirSin = (editable: boolean, registros: Record<string, unknown>[] = []) => {
        api.obtener.mockReturnValue(of(vacio('fue-servidor-publico', { editable, registros })));
        const fixture = crear('fue-servidor-publico', editable, [menu('fue-servidor-publico')]);
        fixture.detectChanges();
        return { fixture, form: interno(fixture).form(), el: fixture.nativeElement as HTMLElement };
      };
      const textosSi = ['Capturar cantidades libres de impuestos'];

      it('sin registro arranca en «No», sin detalle ni textos y sin cambios pendientes', () => {
        const { fixture, form, el } = abrirSin(true);
        expect(form.controls['fueServidorPublico'].value).toBe(0);
        expect(form.dirty).toBe(false);
        expect(interno(fixture).confirmarDescarte()).toBe(true);
        const radios = el.querySelectorAll<HTMLInputElement>('.eleccion input[type="radio"]');
        expect(radios[1].checked).toBe(true);
        expect(el.querySelector('.eleccion__pista')).toBeNull();
        expect(el.querySelector('#campo-remuneracionNeta')).toBeNull();
        for (const t of textosSi) expect(el.textContent).not.toContain(t);
      });

      it('con «Sí» aparecen el detalle y los textos', () => {
        const { fixture, form, el } = abrirSin(true);
        form.controls['fueServidorPublico'].setValue(1);
        fixture.detectChanges();
        expect(el.querySelector('#campo-remuneracionNeta')).not.toBeNull();
        for (const t of textosSi) expect(el.textContent).toContain(t);
      });

      it('con «Sí» guardado se respeta', () => {
        const { form } = abrirSin(true, [{ id: 1, fueServidorPublico: 1 }]);
        expect(form.controls['fueServidorPublico'].value).toBe(1);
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

      it('cambiar a «No» no pregunta y limpia lo capturado, como el sistema anterior', async () => {
        const { fixture, form, radios } = abrir();
        capturar(form, 'remuneracionNeta', '1500');
        const confirmar = preguntar(false);

        radios()[1].click();
        await esperar();
        fixture.detectChanges();

        expect(confirmar).not.toHaveBeenCalled();
        expect(form.controls['fueServidorPublico'].value).toBe(0);
        expect(form.controls['remuneracionNeta'].value).toBeNull();
        expect(radios()[1].checked).toBe(true);
      });
    });
  });

  describe('registro guardado con datos por corregir', () => {
    const conDatos = (clave: string, registro: Record<string, unknown>) => {
      api.obtener.mockReturnValue(
        of({ clave, editable: true, ninguno: false, registros: [registro], catalogos: {} }),
      );
      return crear(clave, true, [menu(clave, { cardinalidad: 'multiple' })]);
    };
    const abrir = async (fixture: ReturnType<typeof crear>, registro: Record<string, unknown>) => {
      await interno(fixture).editar(registro);
      fixture.detectChanges();
    };
    const aviso = (fixture: ReturnType<typeof crear>) =>
      (fixture.nativeElement as HTMLElement).querySelector('.aviso--advertencia');
    // Como lo dejó el sistema viejo: completo salvo el RFC.
    const socio = {
      id: 1,
      relacionTransmisoresId: 1,
      nombreEmpresa: 'ACME',
      rfcEmpresa: null,
      porcentaje: 50,
      tipoParticipacionId: 1,
      tipoSociedadId: 1,
      especifiqueSociedad: 'COOPERATIVA',
      tipoModalidadId: 1,
      tipoRespuestaId: 2,
      partUbicacionId: 1,
      sectorProductivoId: 1,
    };

    it('marca solo los inválidos, avisa y deja el formulario sin cambios', async () => {
      const fixture = conDatos('participacion-empresas', socio);
      await abrir(fixture, socio);
      const { controls } = interno(fixture).form();
      const marcados = Object.keys(controls).filter((n) => controls[n].touched);
      expect(marcados).toEqual(['rfcEmpresa']);
      expect(controls['rfcEmpresa'].invalid).toBe(true);
      expect(interno(fixture).form().dirty).toBe(false);
      expect(aviso(fixture)?.textContent).toContain('datos por corregir');
      expect(aviso(fixture)?.getAttribute('role')).toBe('status');

      await interno(fixture).cancelarCaptura();
      fixture.detectChanges();
      expect(aviso(fixture)).toBeNull();
    });

    it('viajes: el RFC del tercero se valida según el tipo y el aviso se va al corregir', async () => {
      const viaje = {
        id: 1,
        nombrePariente: 'ANA',
        primerApellido: 'RUIZ',
        cumpleanosPariente: '1990-01-01',
        rfcPariente: 'GOLM850312AB1',
        tipoResponsableId: 1,
        tipoTerceroId: 1,
        nombreTercero: 'JUAN PEREZ',
        rfcTercero: 'SIC150310QR5',
        ambitoTerceroId: 3,
        especifiqueAmbito: 'OTRO',
        lugarViajeId: 1,
        motivoViajeId: 1,
        montoViaje: 100,
        tipoMonedaId: 101,
      };
      const fixture = conDatos('viajes', viaje);
      await abrir(fixture, viaje);
      const form = interno(fixture).form();
      const rfc = form.controls['rfcTercero'];
      expect(Object.keys(form.controls).filter((n) => form.controls[n].invalid)).toEqual([
        'rfcTercero',
      ]);
      expect(rfc.touched).toBe(true);
      expect(form.dirty).toBe(false);
      const el = fixture.nativeElement as HTMLElement;
      expect(el.textContent).toContain(MENSAJE_RFC_FISICA);
      expect(aviso(fixture)).not.toBeNull();

      // Como persona moral el mismo RFC vale.
      form.controls['tipoTerceroId'].setValue(2);
      form.controls['razonSocialTercero'].setValue('ACME');
      fixture.detectChanges();
      expect(rfc.valid).toBe(true);
      expect(aviso(fixture)).toBeNull();
      expect(form.dirty).toBe(false);

      rfc.setValue('GOLM850312AB1');
      expect(rfc.errors?.['patronSegun']).toBe(MENSAJE_RFC_MORAL);
      // Sin tipo, cualquiera de los dos formatos.
      form.controls['tipoTerceroId'].setValue(null);
      expect(rfc.valid).toBe(true);
    });

    it('un registro correcto no muestra aviso ni marca campos', async () => {
      const bueno = { ...socio, rfcEmpresa: 'SIC150310QR5' };
      const fixture = conDatos('participacion-empresas', bueno);
      await abrir(fixture, bueno);
      const controles = Object.values(interno(fixture).form().controls);
      expect(controles.some((c) => c.invalid || c.touched)).toBe(false);
      expect(aviso(fixture)).toBeNull();
    });
  });
});
