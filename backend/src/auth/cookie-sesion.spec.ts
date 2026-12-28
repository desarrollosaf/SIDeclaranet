import type { Request, Response } from 'express';
import {
  leerCookieSesion,
  ponerCookieSesion,
  quitarCookieSesion,
} from './cookie-sesion';

describe('cookie de sesión', () => {
  const con = (cookie?: string) => ({ headers: { cookie } }) as Request;

  it.each([true, false])(
    'la pone HttpOnly, Strict, en /api y Secure=%s según la config',
    (segura) => {
      const cookie = jest.fn();
      ponerCookieSesion({ cookie } as unknown as Response, 't', 60, segura);
      expect(cookie).toHaveBeenCalledWith('declaranet_sesion', 't', {
        httpOnly: true,
        sameSite: 'strict',
        path: '/api',
        secure: segura,
        maxAge: 60_000,
      });
    },
  );

  it('la quita con los mismos atributos', () => {
    const clearCookie = jest.fn();
    quitarCookieSesion({ clearCookie } as unknown as Response, true);
    expect(clearCookie).toHaveBeenCalledWith('declaranet_sesion', {
      httpOnly: true,
      sameSite: 'strict',
      path: '/api',
      secure: true,
    });
  });

  it('la lee entre otras cookies', () => {
    expect(
      leerCookieSesion(con('a=1; declaranet_sesion=abc.def.ghi; b=2')),
    ).toBe('abc.def.ghi');
  });

  it.each([
    undefined,
    '',
    ';;;',
    'declaranet_sesion',
    'declaranet_sesion=',
    'x_declaranet_sesion=abc',
  ])('sin cookie utilizable (%s) devuelve null', (cabecera) => {
    expect(leerCookieSesion(con(cabecera))).toBeNull();
  });

  it('tolera valores raros sin lanzar', () => {
    expect(() =>
      leerCookieSesion(con('=%; declaranet_sesion=%E0%A4%A; ;=')),
    ).not.toThrow();
  });
});
