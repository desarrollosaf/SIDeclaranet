import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CatalogosController } from './catalogos.controller';

describe('CatalogosController', () => {
  const listar = jest.fn();
  const controlador = new CatalogosController([
    { nombre: 'municipios', listar },
  ]);

  beforeEach(() => jest.resetAllMocks());

  it('lista un catálogo de la lista blanca por padre', async () => {
    listar.mockResolvedValue([{ id: 1, nombre: 'TOLUCA' }]);
    expect(await controlador.listar('municipios', '15')).toEqual([
      { id: 1, nombre: 'TOLUCA' },
    ]);
    expect(listar).toHaveBeenCalledWith(15);
  });

  it('acepta el parámetro anterior entidad', async () => {
    listar.mockResolvedValue([]);
    await controlador.listar('municipios', undefined, '9');
    expect(listar).toHaveBeenCalledWith(9);
  });

  it('404 si el catálogo no está en la lista blanca', () => {
    expect(() => controlador.listar('usuarios', '1')).toThrow(
      NotFoundException,
    );
    expect(listar).not.toHaveBeenCalled();
  });

  it('400 si falta el padre o no es numérico', () => {
    expect(() => controlador.listar('municipios')).toThrow(BadRequestException);
    expect(() => controlador.listar('municipios', '1; DROP')).toThrow(
      BadRequestException,
    );
  });
});
