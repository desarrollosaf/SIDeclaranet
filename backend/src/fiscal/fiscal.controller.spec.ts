import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Request } from 'express';
import type { DeclaracionAccesoService } from '../declaracion/declaracion-acceso.service';
import { FiscalController } from './fiscal.controller';
import type { FiscalService } from './fiscal.service';

describe('FiscalController', () => {
  const acceso = { obtenerPropia: jest.fn(), obtenerEditable: jest.fn() };
  const fiscal = {
    obtener: jest.fn(),
    guardar: jest.fn(),
    descargar: jest.fn(),
  };
  const controlador = new FiscalController(
    acceso as unknown as DeclaracionAccesoService,
    fiscal as unknown as FiscalService,
  );
  const req = { user: { sub: 7 } } as unknown as Request;

  beforeEach(() => jest.resetAllMocks());

  it('consulta y descarga solo pasan si la declaración es del usuario', async () => {
    acceso.obtenerPropia.mockResolvedValue({ id: 4 });
    await controlador.obtener(4, req);
    await controlador.archivo(4, req);
    expect(acceso.obtenerPropia).toHaveBeenCalledWith(4, 7);
    expect(fiscal.obtener).toHaveBeenCalledWith(4);
    expect(fiscal.descargar).toHaveBeenCalledWith(4);

    acceso.obtenerPropia.mockRejectedValue(new NotFoundException());
    await expect(controlador.archivo(99, req)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(fiscal.descargar).toHaveBeenCalledTimes(1);
  });

  it('guardar exige declaración editable (409 si ya se envió)', async () => {
    acceso.obtenerEditable.mockRejectedValue(new ConflictException());
    await expect(
      controlador.guardar(
        4,
        { requiereCargarEvidencia: false },
        undefined,
        req,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(fiscal.guardar).not.toHaveBeenCalled();
  });
});
