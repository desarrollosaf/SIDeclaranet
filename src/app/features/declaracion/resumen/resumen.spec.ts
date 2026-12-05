import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DeclaracionEstado } from '../declaracion-estado';
import { Resumen } from './resumen';

describe('Resumen (antes de comenzar)', () => {
  const crear = (resumen: object) => {
    const estado = {
      resumen: signal(resumen),
      declaracionId: signal(5),
      avance: signal({ hechas: 1, total: 4 }),
      obligatoriasPendientes: signal([]),
      primeraPendiente: signal({ clave: 'domicilio' }),
      cargando: signal(false),
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: DeclaracionEstado, useValue: estado }],
    });
    const fixture = TestBed.createComponent(Resumen);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  };

  it('patrimonial: documentación sugerida, casos en que no se presenta y botón Continuar', () => {
    const texto = crear({ tipoMovimientoId: 1, aclaracion: 'no-disponible' });
    expect(texto).toContain('Antes de comenzar');
    expect(texto).toContain('SITUACIÓN PATRIMONIAL Y DE INTERESES');
    expect(texto).toContain('Documentación sugerida para el llenado de la declaración');
    expect(texto).toContain('No se presentará declaración inicial');
    expect(texto).toContain('Continuar');
  });

  it('intereses: documentación de intereses y sin los casos patrimoniales', () => {
    const texto = crear({ tipoMovimientoId: 5, aclaracion: 'no-disponible' });
    expect(texto).toContain('DECLARACIÓN DE SITUACIÓN DE INTERESES');
    expect(texto).toContain('fideicomisos');
    expect(texto).not.toContain('No se presentará declaración inicial');
  });

  it('aclaración: texto del artículo 41 y encabezado de aclaraciones', () => {
    const texto = crear({ tipoMovimientoId: 3, aclaracion: 'disponible' });
    expect(texto).toContain('ACLARACIONES DE LA DECLARACIÓN');
    expect(texto).toContain('artículo 41');
    expect(texto).not.toContain('Documentación sugerida');
  });
});
