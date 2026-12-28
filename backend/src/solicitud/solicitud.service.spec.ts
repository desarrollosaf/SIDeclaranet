import { ConflictException, GoneException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import { Declaracion } from '../database/models/declaracion.model';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import { SolicitudDeclaracionReporte } from '../database/models/solicitud-declaracion-reporte.model';
import { TipoMovimiento } from '../database/models/tipo-movimiento.model';
import { TIPO_MOVIMIENTO } from '../declaracion/constantes';
import { DeclaracionPdfService } from '../declaraciones-pdf/declaracion-pdf.service';
import {
  CorreoService,
  type MensajeCorreo,
} from '../documentos/correo.service';
import { AlmacenTokensService } from './almacen-tokens.service';
import {
  ASUNTO_SOLICITUD,
  MENSAJE_ENLACE_CADUCADO,
  MENSAJE_ENLACE_ENVIADO,
  SolicitudService,
} from './solicitud.service';

describe('SolicitudService', () => {
  let service: SolicitudService;
  const entorno = { ...process.env };

  const servidorModel = { findOne: jest.fn(), findByPk: jest.fn() };
  const declaracionModel = { findOne: jest.fn(), findByPk: jest.fn() };
  const tipoModel = { findByPk: jest.fn() };
  const reporteModel = { create: jest.fn() };
  const tokens = { crear: jest.fn(), obtener: jest.fn() };
  const correo = { enviar: jest.fn() };
  const declaracionPdf = { generar: jest.fn() };
  const config = { get: jest.fn() };

  // Deja terminar el trabajo que `solicitar` lanza en segundo plano.
  const segundoPlano = () => new Promise((listo) => setImmediate(listo));

  beforeEach(async () => {
    jest.clearAllMocks();
    delete process.env.ENLACE_EN_RESPUESTA;
    const modulo = await Test.createTestingModule({
      providers: [
        SolicitudService,
        { provide: getModelToken(ServidorPublico), useValue: servidorModel },
        {
          provide: getModelToken(Declaracion, 'declaranet'),
          useValue: declaracionModel,
        },
        {
          provide: getModelToken(TipoMovimiento, 'declaranet'),
          useValue: tipoModel,
        },
        {
          provide: getModelToken(SolicitudDeclaracionReporte, 'declaranet'),
          useValue: reporteModel,
        },
        { provide: AlmacenTokensService, useValue: tokens },
        { provide: CorreoService, useValue: correo },
        { provide: DeclaracionPdfService, useValue: declaracionPdf },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();
    service = modulo.get(SolicitudService);
    modulo.useLogger(false);
    servidorModel.findOne.mockResolvedValue({
      id: 5,
      nombre: 'ANA',
      primerApellido: 'LOPEZ',
      segundoApellido: null,
    });
    correo.enviar.mockResolvedValue({ simulado: true });
    declaracionModel.findOne.mockResolvedValue({ id: 77 });
    tokens.crear.mockReturnValue('tok123');
    config.get.mockReturnValue(null);
    reporteModel.create.mockResolvedValue({});
  });

  afterEach(() => {
    process.env = { ...entorno };
  });

  describe('solicitar', () => {
    const casos: [string, () => void][] = [
      [
        'el correo no existe',
        () => servidorModel.findOne.mockResolvedValue(null),
      ],
      [
        'no hay declaración enviada',
        () => declaracionModel.findOne.mockResolvedValue(null),
      ],
      ['todo es válido', () => undefined],
      [
        'falla el correo',
        () => correo.enviar.mockRejectedValue(new Error('SMTP caído')),
      ],
      [
        'falla la base',
        () => servidorModel.findOne.mockRejectedValue(new Error('sin base')),
      ],
    ];

    it.each(casos)('responde lo mismo cuando %s', async (_caso, preparar) => {
      preparar();
      await expect(service.solicitar('ana@correo.com')).resolves.toEqual({
        mensaje: MENSAJE_ENLACE_ENVIADO,
      });
      await segundoPlano();
    });

    it.each(casos.slice(0, 2))(
      'no genera token, reporte ni correo cuando %s',
      async (_caso, preparar) => {
        preparar();
        await service.solicitar('ana@correo.com');
        await segundoPlano();
        expect(tokens.crear).not.toHaveBeenCalled();
        expect(reporteModel.create).not.toHaveBeenCalled();
        expect(correo.enviar).not.toHaveBeenCalled();
      },
    );

    it('responde sin esperar a que salga el correo', async () => {
      correo.enviar.mockReturnValue(new Promise(() => undefined));
      await expect(service.solicitar('ana@correo.com')).resolves.toEqual({
        mensaje: MENSAJE_ENLACE_ENVIADO,
      });
      await segundoPlano();
      expect(correo.enviar).toHaveBeenCalledTimes(1);
    });

    it('registra el error del correo sin la dirección', async () => {
      const error = jest.spyOn(Logger.prototype, 'error');
      correo.enviar.mockRejectedValue(new Error('rechazado ana@correo.com'));
      await service.solicitar('ana@correo.com');
      await segundoPlano();
      expect(error).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(error.mock.calls)).not.toContain('ana@correo.com');
      error.mockRestore();
    });

    it('no registra direcciones, ni la propia ni la de otro', async () => {
      const log = jest.spyOn(Logger.prototype, 'log');
      const error = jest.spyOn(Logger.prototype, 'error');
      await service.solicitar('ana@correo.com');
      await segundoPlano();
      correo.enviar.mockRejectedValue(new Error('rebotó jefe@correo.com'));
      await service.solicitar('ana@correo.com');
      await segundoPlano();
      const registrado = JSON.stringify([log.mock.calls, error.mock.calls]);
      expect(registrado).toContain('declaración 77');
      expect(registrado).not.toContain('ana@correo.com');
      expect(registrado).not.toContain('jefe@correo.com');
      log.mockRestore();
      error.mockRestore();
    });

    it('con ENLACE_EN_RESPUESTA, un fallo da el mensaje común', async () => {
      process.env.NODE_ENV = 'development';
      process.env.ENLACE_EN_RESPUESTA = 'true';
      correo.enviar.mockRejectedValue(new Error('SMTP caído'));
      await expect(service.solicitar('ana@correo.com')).resolves.toEqual({
        mensaje: MENSAJE_ENLACE_ENVIADO,
      });
    });

    it('guarda el token, registra la solicitud y devuelve el enlace si se pide', async () => {
      process.env.NODE_ENV = 'development';
      process.env.ENLACE_EN_RESPUESTA = 'true';
      const respuesta = await service.solicitar('ana@correo.com');
      expect(servidorModel.findOne).toHaveBeenCalledWith(
        expect.objectContaining({ where: { cPersonal: 'ana@correo.com' } }),
      );
      expect(tokens.crear).toHaveBeenCalledWith(77, 5);
      expect(reporteModel.create).toHaveBeenCalledWith({ declaracionId: 77 });
      expect(respuesta.mensaje).toBe(MENSAJE_ENLACE_ENVIADO);
      expect(respuesta.enlaceDesarrollo).toMatch(/\/solicitud\/tok123$/);
    });

    it('manda el enlace por correo al correo personal', async () => {
      await service.solicitar('ana@correo.com');
      await segundoPlano();
      expect(correo.enviar).toHaveBeenCalledTimes(1);
      const mensaje = (
        correo.enviar.mock.calls as unknown[][]
      )[0][0] as MensajeCorreo;
      expect(mensaje.para).toBe('ana@correo.com');
      expect(mensaje.asunto).toBe(ASUNTO_SOLICITUD);
      expect(mensaje.html).toContain('ANA LOPEZ');
      expect(mensaje.html).toMatch(/\/solicitud\/tok123/);
      expect(mensaje.html).toContain('Ver declaración');
    });

    it('sin ENLACE_EN_RESPUESTA no devuelve el enlace, aun en desarrollo', async () => {
      process.env.NODE_ENV = 'development';
      const respuesta = await service.solicitar('ana@correo.com');
      expect(respuesta).toEqual({ mensaje: MENSAJE_ENLACE_ENVIADO });
    });

    it('no devuelve el enlace en producción, aunque se pida', async () => {
      process.env.NODE_ENV = 'production';
      process.env.ENLACE_EN_RESPUESTA = 'true';
      const respuesta = await service.solicitar('ana@correo.com');
      expect(respuesta).toEqual({ mensaje: MENSAJE_ENLACE_ENVIADO });
      expect(respuesta).not.toHaveProperty('enlaceDesarrollo');
    });
  });

  describe('detalle', () => {
    it('lanza 410 si el token no existe o caducó', async () => {
      tokens.obtener.mockReturnValue(undefined);
      const intento = service.detalle('malo');
      await expect(intento).rejects.toBeInstanceOf(GoneException);
      await expect(intento).rejects.toThrow(MENSAJE_ENLACE_CADUCADO);
    });

    it('lanza 410 si la declaración ya no existe', async () => {
      tokens.obtener.mockReturnValue({
        declaracionId: 77,
        servidorPublicoId: 5,
      });
      declaracionModel.findByPk.mockResolvedValue(null);
      await expect(service.detalle('ok')).rejects.toBeInstanceOf(GoneException);
    });

    describe('con token válido', () => {
      beforeEach(() => {
        tokens.obtener.mockReturnValue({
          declaracionId: 77,
          servidorPublicoId: 5,
        });
        servidorModel.findByPk.mockResolvedValue({
          nombre: 'ANA',
          primerApellido: 'LOPEZ',
          segundoApellido: null,
        });
      });

      it('mapea el tipo de movimiento con su valor', async () => {
        declaracionModel.findByPk.mockResolvedValue({
          id: 77,
          tipoMovimientoId: 2,
          fechaDeclaracion: '2025-05-01',
        });
        tipoModel.findByPk.mockResolvedValue({ valor: 'MODIFICACIÓN' });
        await expect(service.detalle('ok')).resolves.toEqual({
          declaracionId: 77,
          fechaDeclaracion: '2025-05-01',
          tipoMovimiento: 'MODIFICACIÓN',
          nombre: 'ANA LOPEZ',
        });
      });

      it('usa el id si el catálogo no tiene valor', async () => {
        declaracionModel.findByPk.mockResolvedValue({
          id: 77,
          tipoMovimientoId: 2,
          fechaDeclaracion: null,
        });
        tipoModel.findByPk.mockResolvedValue(null);
        const detalle = await service.detalle('ok');
        expect(detalle.tipoMovimiento).toBe(2);
        expect(detalle.fechaDeclaracion).toBeNull();
      });
    });
  });

  describe('pdf', () => {
    it('lanza 410 si el token no existe o caducó', async () => {
      tokens.obtener.mockReturnValue(undefined);
      await expect(service.pdf('malo')).rejects.toBeInstanceOf(GoneException);
      expect(declaracionPdf.generar).not.toHaveBeenCalled();
    });

    it('genera el PDF del servidor y la declaración del token', async () => {
      tokens.obtener.mockReturnValue({
        declaracionId: 77,
        servidorPublicoId: 5,
      });
      declaracionModel.findByPk.mockResolvedValue({
        id: 77,
        tipoMovimientoId: 1,
      });
      const buffer = Buffer.from('%PDF');
      declaracionPdf.generar.mockResolvedValue(buffer);
      await expect(service.pdf('ok')).resolves.toBe(buffer);
      expect(declaracionPdf.generar).toHaveBeenCalledWith(5, 77, true);
    });

    it('lanza 410 si la declaración ya no existe', async () => {
      tokens.obtener.mockReturnValue({
        declaracionId: 77,
        servidorPublicoId: 5,
      });
      declaracionModel.findByPk.mockResolvedValue(null);
      await expect(service.pdf('ok')).rejects.toBeInstanceOf(GoneException);
      expect(declaracionPdf.generar).not.toHaveBeenCalled();
    });
  });

  describe('fecha límite de modificación', () => {
    const { MODIFICACION } = TIPO_MOVIMIENTO;
    const preparar = (tipoMovimientoId: number, fecha: string | null) => {
      tokens.obtener.mockReturnValue({
        declaracionId: 77,
        servidorPublicoId: 5,
      });
      declaracionModel.findByPk.mockResolvedValue({
        id: 77,
        tipoMovimientoId,
        fechaDeclaracion: null,
      });
      config.get.mockReturnValue(fecha);
      declaracionPdf.generar.mockResolvedValue(Buffer.from('%PDF'));
    };

    it('detalle y PDF responden 409 antes de la fecha', async () => {
      preparar(MODIFICACION, '2999-05-01');
      const mensaje =
        'Podrá visualizar su declaración a partir del 1 de mayo de 2999';
      for (const intento of [service.detalle('ok'), service.pdf('ok')]) {
        await expect(intento).rejects.toBeInstanceOf(ConflictException);
        await expect(intento).rejects.toThrow(mensaje);
      }
      expect(config.get).toHaveBeenCalledWith('modificacion.fechaLimite');
      expect(declaracionPdf.generar).not.toHaveBeenCalled();
    });

    it.each([
      ['sin fecha límite', MODIFICACION, null],
      ['después de la fecha', MODIFICACION, '2000-05-01'],
      ['con otro tipo de movimiento', MODIFICACION + 1, '2999-05-01'],
    ])('detalle y PDF normales %s', async (_caso, tipo, fecha) => {
      preparar(tipo, fecha);
      await expect(service.detalle('ok')).resolves.toMatchObject({
        declaracionId: 77,
      });
      await expect(service.pdf('ok')).resolves.toBeInstanceOf(Buffer);
    });
  });
});
