import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { DeclaracionesService } from '../../core/services/declaraciones.service';
import { SeccionMenu, SeccionesService } from '../../core/services/secciones.service';
import { DeclaracionEstado } from './declaracion-estado';

const sec = (clave: string, extra: Partial<SeccionMenu> = {}): SeccionMenu => ({
  clave,
  nombre: clave,
  grupo: 'patrimonial',
  cardinalidad: 'unico',
  obligatoria: false,
  estado: 'pendiente',
  visible: true,
  disponible: true,
  ...extra,
});

describe('DeclaracionEstado', () => {
  const declaraciones = { resumen: vi.fn() };
  const secciones = { listar: vi.fn() };

  const crear = (lista: SeccionMenu[]) => {
    declaraciones.resumen.mockReturnValue(of({ id: 7, editable: true }));
    secciones.listar.mockReturnValue(of(lista));
    TestBed.configureTestingModule({
      providers: [
        DeclaracionEstado,
        { provide: DeclaracionesService, useValue: declaraciones },
        { provide: SeccionesService, useValue: secciones },
      ],
    });
    const estado = TestBed.inject(DeclaracionEstado);
    estado.iniciar(7);
    return estado;
  };

  beforeEach(() => vi.clearAllMocks());

  it('cuenta el avance solo con secciones visibles atendidas', () => {
    const estado = crear([
      sec('a', { estado: 'capturada' }),
      sec('b', { estado: 'ninguno' }),
      sec('c'),
      sec('d', { visible: false, estado: 'capturada' }),
    ]);
    expect(estado.avance()).toEqual({ hechas: 2, total: 3 });
  });

  it('lista las obligatorias pendientes', () => {
    const estado = crear([
      sec('a', { obligatoria: true }),
      sec('b', { obligatoria: true, estado: 'capturada' }),
      sec('c'),
    ]);
    expect(estado.obligatoriasPendientes().map((s) => s.clave)).toEqual(['a']);
  });

  it('la siguiente sección salta las no visibles y las no disponibles', () => {
    const estado = crear([
      sec('a'),
      sec('b', { visible: false }),
      sec('c', { disponible: false }),
      sec('d'),
    ]);
    expect(estado.siguiente('a')?.clave).toBe('d');
    expect(estado.siguiente('d')).toBeNull();
    expect(estado.siguiente('zzz')).toBeNull();
  });

  it('la sección anterior salta las no visibles y las no disponibles', () => {
    const estado = crear([
      sec('a'),
      sec('b', { visible: false }),
      sec('c', { disponible: false }),
      sec('d'),
    ]);
    expect(estado.anterior('d')?.clave).toBe('a');
    expect(estado.anterior('a')).toBeNull();
    expect(estado.anterior('zzz')).toBeNull();
  });

  it('la primera pendiente cae a la primera disponible si todo está atendido', () => {
    const estado = crear([sec('a', { estado: 'capturada' }), sec('b', { estado: 'capturada' })]);
    expect(estado.primeraPendiente()?.clave).toBe('a');
  });

  it('no recarga si se inicia con el mismo id', () => {
    const estado = crear([sec('a')]);
    estado.iniciar(7);
    expect(secciones.listar).toHaveBeenCalledTimes(1);
  });
});
