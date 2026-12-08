import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { DeclaracionesService } from '../../../core/services/declaraciones.service';
import { SeccionMenu, SeccionesService } from '../../../core/services/secciones.service';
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

  it('muestra «Ir a la sección anterior» y «Ir a la siguiente sección» según el orden visible', () => {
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
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('a.btn'),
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

  it('sin información capturada abre con la intro y «Paso X de Y»; Continuar muestra el formulario', () => {
    api.obtener.mockReturnValue(
      of({ clave: 'domicilio', editable: true, ninguno: false, registros: [], catalogos: {} }),
    );
    const fixture = crear('domicilio', true, [
      menu('datos-generales'),
      menu('domicilio'),
      menu('empleo'),
    ]);
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;
    expect(raiz.textContent).toContain('Paso 2 de 3');
    expect(raiz.querySelector('form')).toBeNull();
    const continuar = Array.from(raiz.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('Continuar con la captura'),
    );
    continuar!.click();
    fixture.detectChanges();
    expect(raiz.querySelector('form')).not.toBeNull();
  });
});
