import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getConnectionToken, getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { BcryptService } from '../common/bcrypt/bcrypt.service';
import { ModelHasRole } from '../database/models/model-has-role.model';
import { User } from '../database/models/user.model';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let hashLaravel: string;

  const userModel = { findOne: jest.fn() };
  const sequelize = { query: jest.fn() };
  const modelHasRoleModel = { findAll: jest.fn() };
  const jwtService = {
    signAsync: jest.fn().mockResolvedValue('token-firmado'),
  };
  const config = {
    get: jest.fn((clave: string) => {
      if (clave === 'auth.jwtSecret') return 'secreto';
      if (clave === 'auth.jwtExpiresInSeconds') return 3600;
      return undefined;
    }),
  };

  const usuarioBase = () => ({
    id: 7,
    name: 'Nombre cuenta',
    email: 'ana@correo.com',
    password: hashLaravel,
    verificacion: true,
    servidor: {
      nombre: 'ANA',
      primerApellido: 'LOPEZ',
      segundoApellido: 'RUIZ',
    },
  });

  beforeAll(async () => {
    // Laravel guarda los hashes con prefijo $2y$.
    const hash = await bcrypt.hash('secreto123', 4);
    hashLaravel = hash.replace(/^\$2[abxy]\$/, '$2y$');
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    const modulo = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getConnectionToken(), useValue: sequelize },
        { provide: getModelToken(User), useValue: userModel },
        { provide: getModelToken(ModelHasRole), useValue: modelHasRoleModel },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: config },
        {
          provide: BcryptService,
          useValue: {
            hash: (p: string, c: number) => bcrypt.hash(p, c),
            compare: (p: string, h: string) => bcrypt.compare(p, h),
          },
        },
      ],
    }).compile();
    service = modulo.get(AuthService);
  });

  it('inicia sesión con un hash $2y$ de Laravel y no devuelve la contraseña', async () => {
    userModel.findOne.mockResolvedValue(usuarioBase());
    modelHasRoleModel.findAll.mockResolvedValue([
      { rol: { name: 'Administrador' } },
    ]);

    const res = await service.login('ana@correo.com', 'secreto123');

    expect(res.token).toBe('token-firmado');
    expect(res.usuario).toEqual({
      id: 7,
      nombre: 'ANA LOPEZ RUIZ',
      email: 'ana@correo.com',
      roles: ['Administrador'],
    });
    expect(JSON.stringify(res)).not.toContain(hashLaravel);
    expect(jwtService.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({ sub: 7 }),
      expect.objectContaining({ expiresIn: 3600 }),
    );
  });

  it('firmarToken da el plazo completo y solo guarda sub, email y roles', async () => {
    await service.firmarToken({
      sub: 7,
      email: 'ana@correo.com',
      roles: ['Consulta'],
      iat: 1,
      exp: 2,
    } as never);

    expect(jwtService.signAsync).toHaveBeenCalledWith(
      { sub: 7, email: 'ana@correo.com', roles: ['Consulta'] },
      { secret: 'secreto', expiresIn: 3600 },
    );
  });

  it('rechaza una contraseña incorrecta (401)', async () => {
    userModel.findOne.mockResolvedValue(usuarioBase());
    await expect(
      service.login('ana@correo.com', 'mala'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza un correo inexistente (401)', async () => {
    userModel.findOne.mockResolvedValue(null);
    await expect(service.login('nadie@correo.com', 'x')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('permite entrar a un declarante sin rol ni verificación', async () => {
    userModel.findOne.mockResolvedValue({
      ...usuarioBase(),
      verificacion: false,
    });
    modelHasRoleModel.findAll.mockResolvedValue([]);
    const r = await service.login('ana@correo.com', 'secreto123');
    expect(r.usuario.roles).toEqual([]);
    expect(r.usuario).not.toHaveProperty('password');
  });

  it('sesionVigente falla sin filas y devuelve los roles si existen', async () => {
    sequelize.query.mockResolvedValueOnce([]);
    await expect(service.sesionVigente(7)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    sequelize.query.mockResolvedValueOnce([{ nombre: 'Consulta' }]);
    await expect(service.sesionVigente(7)).resolves.toEqual(['Consulta']);
    sequelize.query.mockResolvedValueOnce([{ nombre: null }]);
    await expect(service.sesionVigente(7)).resolves.toEqual([]);
  });

  it('perfil devuelve el usuario sin contraseña', async () => {
    sequelize.query.mockResolvedValueOnce([{ nombre: 'Consulta' }]);
    userModel.findOne.mockResolvedValue(usuarioBase());
    const perfil = await service.perfil(7);
    expect(perfil).toEqual({
      id: 7,
      nombre: 'ANA LOPEZ RUIZ',
      email: 'ana@correo.com',
      roles: ['Consulta'],
    });
  });
});
