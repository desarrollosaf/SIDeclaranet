import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { FormGroup } from '@angular/forms';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { DeclaracionesService } from '../../../core/services/declaraciones.service';
import { SeccionMenu, SeccionesService } from '../../../core/services/secciones.service';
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

  const crear = (clave: string, editable: boolean, secciones: SeccionMenu[]) => {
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
            paramMap: of(convertToParamMap({ clave })),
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

  beforeEach(() => vi.clearAllMocks());

  /** Miembros protegidos del componente que las pruebas necesitan. */
  interface Interno {
    form: () => FormGroup;
    guardarUnico: () => void;
    elegirNinguno: (ninguno: boolean) => Promise<void>;
    editar: (registro: Record<string, unknown>) => Promise<void>;
    registroEnEdicion: () => unknown;
    confirmarDescarte: () => boolean | Promise<boolean>;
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
    const lista = (ninguno: boolean, secciones = ['participacion-empresas']) => {
      api.obtener.mockReturnValue(
        of({
          clave: 'participacion-empresas',
          editable: true,
          ninguno,
          registros: [],
          catalogos: {},
        }),
      );
      const fixture = crear(
        'participacion-empresas',
        true,
        secciones.map((c) => menu(c, { cardinalidad: 'multiple' })),
      );
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    it('con «No» muestra el renglón verde y sin «No» no', () => {
      const con = lista(true);
      expect(con.querySelector('.sin-informacion[role="status"]')?.textContent).toContain(
        'Sección marcada sin información.',
      );
      TestBed.resetTestingModule();
      const sin = lista(false);
      expect(sin.querySelector('.sin-informacion')).toBeNull();
    });

    it('en lista con «Sí» sale el aviso completo, fuera de .eleccion', () => {
      const el = lista(false);
      const aviso = el.querySelector('.aviso-texto[role="note"]');
      expect(aviso?.textContent).toContain('Todos los datos de la participación en empresas');
      expect(aviso?.closest('.eleccion')).toBeNull();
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
});
