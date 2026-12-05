import type { Request } from 'express';
import { DeclaracionesController } from './declaraciones.controller';
import { DeclaracionesService } from './declaraciones.service';

describe('DeclaracionesController', () => {
  const servicio = { listar: jest.fn(), resumen: jest.fn() };
  const req = { user: { sub: 7 } } as unknown as Request;
  let controlador: DeclaracionesController;

  beforeEach(() => {
    jest.clearAllMocks();
    controlador = new DeclaracionesController(
      servicio as unknown as DeclaracionesService,
    );
  });

  it('lista las declaraciones del usuario de la sesión', () => {
    servicio.listar.mockReturnValue('lista');
    expect(controlador.listar(req)).toBe('lista');
    expect(servicio.listar).toHaveBeenCalledWith(7);
  });

  it('devuelve el resumen con el id y el usuario de la sesión', () => {
    servicio.resumen.mockReturnValue('resumen');
    expect(controlador.resumen(15, req)).toBe('resumen');
    expect(servicio.resumen).toHaveBeenCalledWith(15, 7);
  });
});
