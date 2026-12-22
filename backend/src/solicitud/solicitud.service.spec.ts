import { GoneException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import { Declaracion } from '../database/models/declaracion.model';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import { SolicitudDeclaracionReporte } from '../database/models/solicitud-declaracion-reporte.model';
import { TipoMovimiento } from '../database/models/tipo-movimiento.model';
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
  MENSAJE_SIN_DECLARACION,
  MENSAJE_SIN_SERVIDOR,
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
    reporteModel.create.mockResolvedValue({});
  });

  afterEach(() => {
    process.env = { ...entorno };
  });

  describe('solicitar', () => {
    it('lanza 404 si no hay servidor con ese correo', async () => {
      servidorModel.findOne.mockResolvedValue(null);
      const intento = service.solicitar('ana@correo.com');
      await expect(intento).rejects.toBeInstanceOf(NotFoundException);
      await expect(intento).rejects.toThrow(
        'No se encontró información con el correo ingresado. Verifica la información proporcionada.',
      );
      expect(MENSAJE_SIN_SERVIDOR).toContain('No se encontró información');
      expect(reporteModel.create).not.toHaveBeenCalled();
    });

    it('lanza 404 si no hay declaración enviada', async () => {
      declaracionModel.findOne.mockResolvedValue(null);
      const intento = service.solicitar('ana@correo.com');
      await expect(intento).rejects.toBeInstanceOf(NotFoundException);
      await expect(intento).rejects.toThrow(MENSAJE_SIN_DECLARACION);
      expect(tokens.crear).not.toHaveBeenCalled();
      expect(reporteModel.create).not.toHaveBeenCalled();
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

    it('no manda correo si no hay declaración enviada', async () => {
      declaracionModel.findOne.mockResolvedValue(null);
      await expect(service.solicitar('ana@correo.com')).rejects.toThrow();
      expect(correo.enviar).not.toHaveBeenCalled();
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
      const buffer = Buffer.from('%PDF');
      declaracionPdf.generar.mockResolvedValue(buffer);
      await expect(service.pdf('ok')).resolves.toBe(buffer);
      expect(declaracionPdf.generar).toHaveBeenCalledWith(5, 77);
    });
  });
});
