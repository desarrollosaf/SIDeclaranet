import {
  BadRequestException,
  GoneException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { BcryptService } from '../common/bcrypt/bcrypt.service';
import {
  ASUNTO_RESTABLECER,
  ContrasenaService,
  hashToken,
  MENSAJE_ACTUAL_INCORRECTA,
  MENSAJE_CAMBIADA,
  MENSAJE_ENLACE_INVALIDO,
  MENSAJE_IGUAL_A_ACTUAL,
  MENSAJE_NO_HABILITADO,
  MENSAJE_OLVIDE,
  MENSAJE_RESTABLECIDA,
} from './contrasena.service';
import type { MensajeCorreo } from '../documentos/correo.service';

/** Primer argumento de la llamada `i` de un mock, con tipo. */
const argumento = <T>(fn: jest.Mock, i = 0): T =>
  (fn.mock.calls as unknown[][])[i][0] as T;

describe('ContrasenaService', () => {
  const entorno = { ...process.env };
  const userModel = {
    findOne: jest.fn(),
    findByPk: jest.fn(),
    update: jest.fn(),
  };
  const restablecimientoModel = {
    update: jest.fn(),
    create: jest.fn(),
    findOne: jest.fn(),
  };
  const correo = { enviar: jest.fn() };
  // Delega en bcryptjs directo (sin workers) para que la prueba no abra hilos.
  const bcryptService: BcryptService = {
    hash: (p: string, c: number) => bcrypt.hash(p, c),
    compare: (p: string, h: string) => bcrypt.compare(p, h),
  } as unknown as BcryptService;
  let valores: Record<string, string>;
  const config = { get: (k: string) => valores[k] } as unknown as ConfigService;
  let servicio: ContrasenaService;
  const ahora = new Date('2026-12-05T10:00:00Z');
  // Deja terminar el trabajo que `solicitar` lanza en segundo plano.
  const segundoPlano = () => new Promise((listo) => setImmediate(listo));

  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.ENLACE_EN_RESPUESTA;
    valores = {
      FRONTEND_URL: 'http://front.local/',
      CONTRASENA_ACTUALIZAR_USERS: 'true',
    };
    servicio = new ContrasenaService(
      userModel as never,
      restablecimientoModel as never,
      correo as never,
      config,
      bcryptService,
    );
    restablecimientoModel.update.mockResolvedValue([1]);
    userModel.update.mockResolvedValue([1]);
    correo.enviar.mockResolvedValue({ simulado: true });
  });

  afterEach(() => {
    process.env = { ...entorno };
  });

  describe('solicitar', () => {
    it.each(['', 'false'])(
      'con la escritura apagada (%j) da el mismo 503 exista o no la cuenta',
      async (valor) => {
        valores.CONTRASENA_ACTUALIZAR_USERS = valor;
        for (const cuenta of [{ id: 9, email: 'a@b.mx', name: 'a' }, null]) {
          userModel.findOne.mockResolvedValue(cuenta);
          await expect(servicio.solicitar('a@b.mx', ahora)).rejects.toThrow(
            new ServiceUnavailableException(MENSAJE_NO_HABILITADO),
          );
        }
        await segundoPlano();
        expect(userModel.findOne).not.toHaveBeenCalled();
        expect(restablecimientoModel.update).not.toHaveBeenCalled();
        expect(restablecimientoModel.create).not.toHaveBeenCalled();
        expect(correo.enviar).not.toHaveBeenCalled();
      },
    );

    it('sin cuenta responde lo mismo y no crea enlace ni manda correo', async () => {
      userModel.findOne.mockResolvedValue(null);
      await expect(servicio.solicitar('x@y.mx', ahora)).resolves.toEqual({
        mensaje: MENSAJE_OLVIDE,
      });
      await segundoPlano();
      expect(restablecimientoModel.create).not.toHaveBeenCalled();
      expect(correo.enviar).not.toHaveBeenCalled();
    });

    it('invalida enlaces previos, guarda solo el hash y manda el correo', async () => {
      process.env.NODE_ENV = 'development';
      process.env.ENLACE_EN_RESPUESTA = 'true';
      userModel.findOne.mockResolvedValue({
        id: 9,
        email: 'ana@correo.com',
        name: 'ana',
        servidor: { nombre: 'ANA', primerApellido: 'LOPEZ' },
      });
      const r = await servicio.solicitar('ana@correo.com', ahora);
      expect(r.mensaje).toBe(MENSAJE_OLVIDE);
      const token = r.enlaceDesarrollo!.split('/restablecer-contrasena/')[1];
      expect(r.enlaceDesarrollo).toBe(
        `http://front.local/restablecer-contrasena/${token}`,
      );
      expect(restablecimientoModel.update).toHaveBeenCalledWith(
        { usadoEn: ahora },
        { where: { userId: 9, usadoEn: null } },
      );
      const creado = argumento<{
        userId: number;
        tokenHash: string;
        expiraEn: Date;
      }>(restablecimientoModel.create);
      expect(creado.userId).toBe(9);
      expect(creado.tokenHash).toBe(hashToken(token));
      expect(creado.tokenHash).not.toContain(token);
      expect(creado.expiraEn).toEqual(new Date(ahora.getTime() + 60 * 60_000));
      const mensaje = argumento<MensajeCorreo>(correo.enviar);
      expect(mensaje.para).toBe('ana@correo.com');
      expect(mensaje.asunto).toBe(ASUNTO_RESTABLECER);
      expect(mensaje.html).toContain('ANA LOPEZ');
      expect(mensaje.html).toContain(token);
    });

    it('sin ENLACE_EN_RESPUESTA no devuelve el enlace, aun en desarrollo', async () => {
      process.env.NODE_ENV = 'development';
      userModel.findOne.mockResolvedValue({
        id: 9,
        email: 'a@b.mx',
        name: 'a',
      });
      const r = await servicio.solicitar('a@b.mx', ahora);
      expect(r).toEqual({ mensaje: MENSAJE_OLVIDE });
      await segundoPlano();
      expect(correo.enviar).toHaveBeenCalled();
    });

    it('responde sin esperar a que salga el correo', async () => {
      userModel.findOne.mockResolvedValue({
        id: 9,
        email: 'a@b.mx',
        name: 'a',
      });
      correo.enviar.mockReturnValue(new Promise(() => undefined));
      await expect(servicio.solicitar('a@b.mx', ahora)).resolves.toEqual({
        mensaje: MENSAJE_OLVIDE,
      });
      await segundoPlano();
      expect(correo.enviar).toHaveBeenCalledTimes(1);
    });

    it.each(['', 'true'])(
      'si falla el correo responde lo mismo y no registra la dirección (%j)',
      async (enlaceEnRespuesta) => {
        process.env.NODE_ENV = 'development';
        process.env.ENLACE_EN_RESPUESTA = enlaceEnRespuesta;
        const error = jest
          .spyOn(Logger.prototype, 'error')
          .mockImplementation(() => undefined);
        userModel.findOne.mockResolvedValue({
          id: 9,
          email: 'a@b.mx',
          name: 'a',
        });
        correo.enviar.mockRejectedValue(new Error('rechazado A@B.mx'));
        await expect(servicio.solicitar('a@b.mx', ahora)).resolves.toEqual({
          mensaje: MENSAJE_OLVIDE,
        });
        await segundoPlano();
        expect(error).toHaveBeenCalledTimes(1);
        expect(JSON.stringify(error.mock.calls)).not.toContain('A@B.mx');
        error.mockRestore();
      },
    );

    it('respeta RESTABLECER_VIGENCIA_MINUTOS y no devuelve el enlace en producción', async () => {
      process.env.NODE_ENV = 'production';
      process.env.ENLACE_EN_RESPUESTA = 'true';
      valores.RESTABLECER_VIGENCIA_MINUTOS = '15';
      userModel.findOne.mockResolvedValue({
        id: 9,
        email: 'a@b.mx',
        name: 'a',
      });
      const r = await servicio.solicitar('a@b.mx', ahora);
      expect(r).toEqual({ mensaje: MENSAJE_OLVIDE });
      await segundoPlano();
      expect(
        argumento<{ expiraEn: Date }>(restablecimientoModel.create).expiraEn,
      ).toEqual(new Date(ahora.getTime() + 15 * 60_000));
    });
  });

  describe('verificar', () => {
    it('410 si el enlace no está vigente', async () => {
      restablecimientoModel.findOne.mockResolvedValue(null);
      await expect(servicio.verificar('t', ahora)).rejects.toThrow(
        MENSAJE_ENLACE_INVALIDO,
      );
    });

    it('busca por hash y devuelve el correo enmascarado', async () => {
      restablecimientoModel.findOne.mockResolvedValue({ id: 1, userId: 9 });
      userModel.findByPk.mockResolvedValue({ email: 'ana@correo.com' });
      await expect(servicio.verificar('tok', ahora)).resolves.toEqual({
        email: 'a***@correo.com',
      });
      const { where } = argumento<{
        where: { tokenHash: string; usadoEn: unknown };
      }>(restablecimientoModel.findOne);
      expect(where.tokenHash).toBe(hashToken('tok'));
      expect(where.usadoEn).toBeNull();
    });
  });

  describe('restablecer', () => {
    it('503 si la escritura en users no está habilitada', async () => {
      valores.CONTRASENA_ACTUALIZAR_USERS = '';
      await expect(
        servicio.restablecer('t', 'nueva1234', ahora),
      ).rejects.toThrow(ServiceUnavailableException);
      await expect(
        servicio.restablecer('t', 'nueva1234', ahora),
      ).rejects.toThrow(MENSAJE_NO_HABILITADO);
      expect(userModel.update).not.toHaveBeenCalled();
    });

    it('410 si el enlace no está vigente', async () => {
      restablecimientoModel.findOne.mockResolvedValue(null);
      await expect(
        servicio.restablecer('t', 'nueva1234', ahora),
      ).rejects.toBeInstanceOf(GoneException);
      expect(userModel.update).not.toHaveBeenCalled();
    });

    it('410 si otro envío ya usó el enlace', async () => {
      restablecimientoModel.findOne.mockResolvedValue({ id: 1, userId: 9 });
      restablecimientoModel.update.mockResolvedValue([0]);
      await expect(
        servicio.restablecer('t', 'nueva1234', ahora),
      ).rejects.toBeInstanceOf(GoneException);
      expect(userModel.update).not.toHaveBeenCalled();
    });

    it('marca el enlace usado y guarda la contraseña con bcrypt', async () => {
      restablecimientoModel.findOne.mockResolvedValue({ id: 1, userId: 9 });
      await expect(
        servicio.restablecer('t', 'nueva1234', ahora),
      ).resolves.toEqual({ mensaje: MENSAJE_RESTABLECIDA });
      expect(restablecimientoModel.update).toHaveBeenCalledWith(
        { usadoEn: ahora },
        { where: { id: 1, usadoEn: null } },
      );
      const [{ password }, { where }] = (
        userModel.update.mock.calls as unknown[][]
      )[0] as [{ password: string }, { where: unknown }];
      expect(where).toEqual({ id: 9 });
      expect(password).not.toBe('nueva1234');
      await expect(bcrypt.compare('nueva1234', password)).resolves.toBe(true);
    });
  });

  describe('cambiar', () => {
    let hashActual: string;

    beforeAll(async () => {
      // Como los guarda Laravel ($2y$).
      hashActual = (await bcrypt.hash('actual123', 4)).replace(
        /^\$2b\$/,
        '$2y$',
      );
    });

    beforeEach(() => {
      userModel.findByPk.mockResolvedValue({ id: 9, password: hashActual });
    });

    it('400 si la contraseña actual no coincide', async () => {
      await expect(servicio.cambiar(9, 'otra', 'nueva1234')).rejects.toThrow(
        MENSAJE_ACTUAL_INCORRECTA,
      );
      expect(userModel.update).not.toHaveBeenCalled();
    });

    it('400 si la nueva es igual a la actual', async () => {
      await expect(
        servicio.cambiar(9, 'actual123', 'actual123'),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        servicio.cambiar(9, 'actual123', 'actual123'),
      ).rejects.toThrow(MENSAJE_IGUAL_A_ACTUAL);
    });

    it('503 si la escritura en users no está habilitada', async () => {
      valores.CONTRASENA_ACTUALIZAR_USERS = 'false';
      await expect(
        servicio.cambiar(9, 'actual123', 'nueva1234'),
      ).rejects.toBeInstanceOf(ServiceUnavailableException);
    });

    it('guarda la nueva e invalida enlaces pendientes', async () => {
      await expect(
        servicio.cambiar(9, 'actual123', 'nueva1234'),
      ).resolves.toEqual({ mensaje: MENSAJE_CAMBIADA });
      const [{ password }] = (
        userModel.update.mock.calls as unknown[][]
      )[0] as [{ password: string }];
      await expect(bcrypt.compare('nueva1234', password)).resolves.toBe(true);
      const [valores, opciones] = (
        restablecimientoModel.update.mock.calls as unknown[][]
      )[0] as [{ usadoEn: unknown }, unknown];
      expect(valores.usadoEn).toBeInstanceOf(Date);
      expect(opciones).toEqual({ where: { userId: 9, usadoEn: null } });
    });
  });
});
