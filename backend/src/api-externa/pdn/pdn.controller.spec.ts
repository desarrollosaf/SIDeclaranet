import type { Request, Response } from 'express';
import type { OauthService } from './oauth.service';
import { PdnController } from './pdn.controller';
import type { PdnService } from './pdn.service';

describe('PdnController /api/declaraciones', () => {
  it('si la base falla al validar el token responde 500 en JSON, sin redirigir', async () => {
    const exportar = jest.fn();
    const controlador = new PdnController(
      { exportar } as unknown as PdnService,
      {
        validar: jest.fn().mockRejectedValue(new Error('base caída')),
      } as unknown as OauthService,
    );
    const req = {
      ip: '127.0.0.1',
      protocol: 'https',
      get: () => undefined,
    } as unknown as Request;
    const res = {
      set: jest.fn().mockReturnThis(),
      status: jest.fn().mockReturnThis(),
      type: jest.fn().mockReturnThis(),
      send: jest.fn().mockReturnThis(),
      redirect: jest.fn(),
    };

    await controlador.declaraciones(req, res as unknown as Response);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.type).toHaveBeenCalledWith('application/json');
    expect(res.send).toHaveBeenCalledWith(
      '{"code":"500","message":"Error inesperado 1"}',
    );
    expect(res.redirect).not.toHaveBeenCalled();
    expect(exportar).not.toHaveBeenCalled();
  });
});
