import { Test } from '@nestjs/testing';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { EnvioController } from './envio.controller';
import { EnvioService } from './envio.service';

describe('EnvioController', () => {
  let controller: EnvioController;
  const servicio = { estado: jest.fn(), enviar: jest.fn() };
  const req = { user: { sub: 7 } } as unknown as Request;

  beforeEach(async () => {
    jest.clearAllMocks();
    const modulo = await Test.createTestingModule({
      controllers: [EnvioController],
      providers: [{ provide: EnvioService, useValue: servicio }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = modulo.get(EnvioController);
  });

  it('GET consulta el estado con el usuario de la sesión', async () => {
    servicio.estado.mockResolvedValue({ enviada: false, faltantes: [] });
    await expect(controller.estado(3, req)).resolves.toEqual({
      enviada: false,
      faltantes: [],
    });
    expect(servicio.estado).toHaveBeenCalledWith(3, 7);
  });

  it('POST envía con el usuario de la sesión', async () => {
    servicio.enviar.mockResolvedValue({ mensaje: 'ok' });
    await expect(controller.enviar(3, req)).resolves.toEqual({ mensaje: 'ok' });
    expect(servicio.enviar).toHaveBeenCalledWith(3, 7);
  });
});
