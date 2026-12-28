import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { routes } from '../../app.routes';
import { NoEncontrada } from './no-encontrada';

describe('NoEncontrada', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  it('muestra solo el título; el logo lleva al inicio', () => {
    const fixture = TestBed.createComponent(NoEncontrada);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('h1')?.textContent).toContain('Página no encontrada');
    expect(el.querySelector('a.marca')?.getAttribute('href')).toBe('/home');
    expect(el.querySelector('.btn, button')).toBeNull();
  });

  it('una dirección desconocida muestra esta pantalla y conserva la URL', async () => {
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/no/existe?x=1', NoEncontrada);

    expect(TestBed.inject(Router).url).toBe('/no/existe?x=1');
  });
});
