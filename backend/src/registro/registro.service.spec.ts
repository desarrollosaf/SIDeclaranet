import {
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { UniqueConstraintError } from 'sequelize';
import { BcryptService } from '../common/bcrypt/bcrypt.service';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import { TipoDependencia } from '../database/models/tipo-dependencia.model';
import { TipoDepartamento } from '../database/models/tipo-departamento.model';
import { TipoDireccion } from '../database/models/tipo-direccion.model';
import { User } from '../database/models/user.model';
import { RegistroDto } from './dto/registro.dto';
import {
  MENSAJE_CORREO_EN_USO,
  MENSAJE_CUENTA_EXISTENTE,
  MENSAJE_REGISTRO_EXITOSO,
  MENSAJE_SIN_COINCIDENCIA,
  RegistroService,
} from './registro.service';

describe('RegistroService', () => {
  let service: RegistroService;

  const transaccion = { id: 'tx' };
  const sequelize = {
    transaction: jest.fn((cb: (t: unknown) => Promise<unknown>) =>
      cb(transaccion),
    ),
  };
  const userModel = { findOne: jest.fn(), create: jest.fn() };
  const servidorModel = { findOne: jest.fn(), update: jest.fn() };
  const dependenciaModel = { findAll: jest.fn() };
  const direccionModel = { findAll: jest.fn() };
  const departamentoModel = { findAll: jest.fn() };

  const dto = (): RegistroDto => ({
    rfc: 'ABCD800101',
    homoclave: 'XY1',
    curp: 'ABCD800101HMCRRS09',
    nombre: 'ANA',
    primerApellido: 'LOPEZ',
    segundoApellido: 'RUIZ',
    cveIssemym: '1234567',
    tipoDependencia: 1,
    tipoDireccion: 2,
    tipoDepartamento: 3,
    email: 'ana@correo.com',
    confirmarEmail: 'ana@correo.com',
    password: 'secreto123',
    confirmarPassword: 'secreto123',
    aceptaAviso: true,
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    const modulo = await Test.createTestingModule({
      providers: [
        RegistroService,
        { provide: getConnectionToken(), useValue: sequelize },
        { provide: getModelToken(User), useValue: userModel },
        { provide: getModelToken(ServidorPublico), useValue: servidorModel },
        {
          provide: getModelToken(TipoDependencia),
          useValue: dependenciaModel,
        },
        { provide: getModelToken(TipoDireccion), useValue: direccionModel },
        {
          provide: getModelToken(TipoDepartamento),
          useValue: departamentoModel,
        },
        {
          provide: BcryptService,
          useValue: {
            hash: (p: string, c: number) => bcrypt.hash(p, c),
            compare: (p: string, h: string) => bcrypt.compare(p, h),
          },
        },
      ],
    }).compile();
    service = modulo.get(RegistroService);
    servidorModel.findOne.mockResolvedValue({ id: 9, rfc: 'ABCD800101' });
    userModel.findOne.mockResolvedValue(null);
    userModel.create.mockResolvedValue({});
    servidorModel.update.mockResolvedValue([1]);
  });

  it('responde 422 si los datos no coinciden con el padrón', async () => {
    servidorModel.findOne.mockResolvedValue(null);
    const intento = service.registrar(dto());
    await expect(intento).rejects.toBeInstanceOf(UnprocessableEntityException);
    await expect(intento).rejects.toThrow(MENSAJE_SIN_COINCIDENCIA);
    expect(userModel.create).not.toHaveBeenCalled();
    expect(servidorModel.update).not.toHaveBeenCalled();
  });

  it('responde 409 si el servidor público ya tiene cuenta', async () => {
    userModel.findOne.mockResolvedValueOnce({ id: 1 });
    const intento = service.registrar(dto());
    await expect(intento).rejects.toBeInstanceOf(ConflictException);
    await expect(intento).rejects.toThrow(MENSAJE_CUENTA_EXISTENTE);
    expect(userModel.create).not.toHaveBeenCalled();
  });

  it('responde 409 si el correo ya lo usa otra cuenta', async () => {
    userModel.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 5 });
    const intento = service.registrar(dto());
    await expect(intento).rejects.toBeInstanceOf(ConflictException);
    await expect(intento).rejects.toThrow(MENSAJE_CORREO_EN_USO);
    expect(userModel.create).not.toHaveBeenCalled();
  });

  it('responde 409 si el correo se duplica justo al insertar', async () => {
    userModel.create.mockRejectedValue(new UniqueConstraintError({}));
    await expect(service.registrar(dto())).rejects.toThrow(
      MENSAJE_CORREO_EN_USO,
    );
    expect(servidorModel.update).not.toHaveBeenCalled();
  });

  it('crea la cuenta con la contraseña cifrada y marca solo registro y c_personal', async () => {
    const respuesta = await service.registrar(dto());

    expect(respuesta).toEqual({ mensaje: MENSAJE_REGISTRO_EXITOSO });
    expect(sequelize.transaction).toHaveBeenCalledTimes(1);

    const [valores, opciones] = userModel.create.mock.calls[0] as [
      Record<string, string | number>,
      { transaction: unknown },
    ];
    expect(valores.servidorPublicoId).toBe(9);
    expect(valores.name).toBe('ABCD800101');
    expect(valores.email).toBe('ana@correo.com');
    expect(valores.password).not.toBe('secreto123');
    expect(await bcrypt.compare('secreto123', String(valores.password))).toBe(
      true,
    );
    expect(opciones.transaction).toBe(transaccion);

    expect(servidorModel.update).toHaveBeenCalledWith(
      { registro: true, cPersonal: 'ana@correo.com' },
      {
        where: { id: 9 },
        fields: ['registro', 'cPersonal'],
        transaction: transaccion,
      },
    );
  });

  it('no devuelve la contraseña ni el hash', async () => {
    const respuesta = await service.registrar(dto());
    expect(JSON.stringify(respuesta)).not.toMatch(/\$2[aby]\$|secreto123/);
  });

  describe('catálogos', () => {
    it('lista dependencias ordenadas por nombre', async () => {
      dependenciaModel.findAll.mockResolvedValue([{ id: 1, nombre: 'A' }]);
      await expect(service.dependencias()).resolves.toEqual([
        { id: 1, nombre: 'A' },
      ]);
      expect(dependenciaModel.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ order: [['nombre', 'ASC']] }),
      );
    });

    it('filtra direcciones por dependencia y departamentos por dirección', async () => {
      direccionModel.findAll.mockResolvedValue([]);
      departamentoModel.findAll.mockResolvedValue([]);
      await service.direcciones(4);
      await service.departamentos(8);
      expect(direccionModel.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ where: { idDependencia: 4 } }),
      );
      expect(departamentoModel.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ where: { idDireccion: 8 } }),
      );
    });
  });
});
