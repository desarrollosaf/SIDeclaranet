import { TestBed } from '@angular/core/testing';
import { FichasRegistros, subtituloFicha, tituloFicha } from './fichas-registros';

const cols = [
  { campo: 'a', titulo: 'A' },
  { campo: 'b', titulo: 'B' },
  { campo: 'c', titulo: 'C' },
];

describe('FichasRegistros', () => {
  const crear = (registros: object[], soloLectura = false) => {
    const fixture = TestBed.createComponent(FichasRegistros);
    fixture.componentRef.setInput('registros', registros);
    fixture.componentRef.setInput('titulo', (r: { id: number }) => `T${r.id}`);
    fixture.componentRef.setInput('subtitulo', () => 'sub');
    fixture.componentRef.setInput('soloLectura', soloLectura);
    fixture.detectChanges();
    return fixture;
  };

  it('pinta título, subtítulo y chip solo si no es alta; emite editar y baja', () => {
    const fixture = crear([
      { id: 1, tipoOperacionId: 1 },
      { id: 2, tipoOperacionId: 2 },
    ]);
    const el = fixture.nativeElement as HTMLElement;
    const fichas = el.querySelectorAll('.ficha');
    expect(fichas[0].querySelector('.ficha__titulo')?.textContent).toBe('T1');
    expect(fichas[0].querySelector('app-chip-estatus')).toBeNull();
    expect(fichas[1].querySelector('app-chip-estatus')?.textContent).toContain('Modificado');
    const editar = vi.fn();
    const baja = vi.fn();
    fixture.componentInstance.editar.subscribe(editar);
    fixture.componentInstance.baja.subscribe(baja);
    el.querySelector<HTMLButtonElement>('button[aria-label="Editar"]')!.click();
    el.querySelector<HTMLButtonElement>('button[aria-label="Dar de baja"]')!.click();
    expect(editar).toHaveBeenCalledWith({ id: 1, tipoOperacionId: 1 });
    expect(baja).toHaveBeenCalledWith({ id: 1, tipoOperacionId: 1 });
  });

  it('sin botones en solo lectura ni en registros dados de baja', () => {
    expect(
      crear([{ id: 1, tipoOperacionId: 1 }], true).nativeElement.querySelector('button'),
    ).toBeNull();
    expect(crear([{ id: 1, tipoOperacionId: 4 }]).nativeElement.querySelector('button')).toBeNull();
  });

  it('título y subtítulo salen de las columnas', () => {
    const celda = (c: string) => ({ a: 'X', b: '—', c: 'Z' })[c] ?? '';
    expect(tituloFicha(cols, celda)).toBe('X');
    expect(subtituloFicha(cols, celda)).toBe('Z');
    expect(tituloFicha(cols, () => '—')).toBe('Registro sin nombre');
  });
});
