import { ConflictException, NotFoundException } from '@nestjs/common';
import { DeclaracionAccesoService } from './declaracion-acceso.service';

describe('DeclaracionAccesoService', () => {
  const userModel = { findByPk: jest.fn() };
  const declaracionModel = { findOne: jest.fn() };
  let servicio: DeclaracionAccesoService;

  beforeEach(() => {
    jest.resetAllMocks();
    userModel.findByPk.mockResolvedValue({ id: 7, servidorPublicoId: 70 });
    servicio = new DeclaracionAccesoService(
      userModel as never,
      declaracionModel as never,
    );
  });

  it('servidorDeUsuario devuelve el servidor del usuario', async () => {
    await expect(servicio.servidorDeUsuario(7)).resolves.toBe(70);
  });

  it('404 si el usuario no existe', async () => {
    userModel.findByPk.mockResolvedValue(null);
    await expect(servicio.obtenerPropia(1, 7)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('obtenerPropia busca por id y servidor del usuario', async () => {
    const declaracion = { id: 5 };
    declaracionModel.findOne.mockResolvedValue(declaracion);
    await expect(servicio.obtenerPropia(5, 7)).resolves.toBe(declaracion);
    expect(declaracionModel.findOne).toHaveBeenCalledWith({
      where: { id: 5, servidorPublicoId: 70 },
    });
  });

  it('404 "Declaración no encontrada" si no existe o no es suya', async () => {
    declaracionModel.findOne.mockResolvedValue(null);
    await expect(servicio.obtenerPropia(5, 7)).rejects.toThrow(
      new NotFoundException('Declaración no encontrada'),
    );
  });

  it('obtenerEditable devuelve la declaración no enviada', async () => {
    const declaracion = {
      id: 5,
      estatusDeclaracionId: 1,
      fechaEnvio: null,
    };
    declaracionModel.findOne.mockResolvedValue(declaracion);
    await expect(servicio.obtenerEditable(5, 7)).resolves.toBe(declaracion);
  });

  it('obtenerEditable da 409 si el estatus es Enviada', async () => {
    declaracionModel.findOne.mockResolvedValue({
      estatusDeclaracionId: 3,
      fechaEnvio: null,
    });
    await expect(servicio.obtenerEditable(5, 7)).rejects.toThrow(
      new ConflictException('La declaración ya fue enviada'),
    );
  });

  it('obtenerEditable da 409 si tiene fecha de envío', async () => {
    declaracionModel.findOne.mockResolvedValue({
      estatusDeclaracionId: 2,
      fechaEnvio: '2026-05-01',
    });
    await expect(servicio.obtenerEditable(5, 7)).rejects.toThrow(
      ConflictException,
    );
  });

  it('obtenerEditable da 404 si no es suya (antes que 409)', async () => {
    declaracionModel.findOne.mockResolvedValue(null);
    await expect(servicio.obtenerEditable(5, 7)).rejects.toThrow(
      NotFoundException,
    );
  });
});
