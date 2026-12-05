import { Op } from 'sequelize';
import { DeclaracionesService } from './declaraciones.service';

const declaracion = (extra: Record<string, unknown> = {}) => ({
  id: 1,
  servidorPublicoId: 70,
  tipoMovimientoId: 1,
  estatusDeclaracionId: 1,
  fechaDeclaracion: '2026-05-01',
  fechaEnvio: null,
  obligado: true,
  nivelCargo: null,
  ...extra,
});

describe('DeclaracionesService', () => {
  const acceso = { servidorDeUsuario: jest.fn(), obtenerPropia: jest.fn() };
  const servidorModel = { findByPk: jest.fn() };
  const declaracionModel = { findAll: jest.fn() };
  const tipoModel = { findAll: jest.fn() };
  const estatusModel = { findAll: jest.fn() };
  const aclaraciones = { estado: jest.fn() };
  const config = { get: jest.fn() };
  let servicio: DeclaracionesService;

  beforeEach(() => {
    jest.resetAllMocks();
    aclaraciones.estado.mockResolvedValue('no-disponible');
    acceso.servidorDeUsuario.mockResolvedValue(70);
    servidorModel.findByPk.mockResolvedValue({ id: 70, nivelCargo: '30' });
    tipoModel.findAll.mockResolvedValue([
      { id: 1, valor: 'Inicial' },
      { id: 3, valor: 'Modificación' },
    ]);
    estatusModel.findAll.mockResolvedValue([
      { id: 1, estatus: 'Iniciada' },
      { id: 3, estatus: 'Enviada' },
    ]);
    servicio = new DeclaracionesService(
      acceso as never,
      servidorModel as never,
      declaracionModel as never,
      tipoModel as never,
      estatusModel as never,
      aclaraciones as never,
      config as never,
    );
  });

  describe('listar()', () => {
    it('consulta pendientes y enviadas de 60 días, sin intereses ni no obligadas', async () => {
      declaracionModel.findAll.mockResolvedValue([]);
      const ahora = new Date('2026-06-10T12:00:00Z');
      await expect(servicio.listar(7, ahora)).resolves.toEqual([]);
      expect(acceso.servidorDeUsuario).toHaveBeenCalledWith(7);
      const args = (
        declaracionModel.findAll.mock.calls[0] as [
          { where: Record<string | symbol, unknown>; order: unknown },
        ]
      )[0];
      expect(args.where.servidorPublicoId).toBe(70);
      expect(args.where.tipoMovimientoId).toEqual({ [Op.ne]: 5 });
      expect(args.where.obligado).toEqual({ [Op.ne]: 0 });
      expect(args.where[Op.or]).toEqual([
        { fechaEnvio: null },
        {
          estatusDeclaracionId: 3,
          updatedAt: {
            [Op.between]: [new Date('2026-04-11T12:00:00Z'), ahora],
          },
        },
      ]);
      expect(args.order).toEqual([['updatedAt', 'DESC']]);
    });

    it('arma el resumen con catálogos, versión y editable', async () => {
      declaracionModel.findAll.mockResolvedValue([
        declaracion(),
        declaracion({
          id: 2,
          tipoMovimientoId: 3,
          estatusDeclaracionId: 3,
          fechaEnvio: '2026-05-20',
          nivelCargo: '10',
        }),
      ]);
      const filas = await servicio.listar(7);
      expect(filas).toEqual([
        {
          id: 1,
          tipoMovimientoId: 1,
          tipoMovimiento: 'Inicial',
          estatusId: 1,
          estatus: 'Iniciada',
          obligado: true,
          fechaDeclaracion: '2026-05-01',
          fechaEnvio: null,
          version: 'completa',
          editable: true,
          aclaracion: 'no-disponible',
          pdfDisponibleDesde: null,
        },
        {
          id: 2,
          tipoMovimientoId: 3,
          tipoMovimiento: 'Modificación',
          estatusId: 3,
          estatus: 'Enviada',
          obligado: true,
          fechaDeclaracion: '2026-05-01',
          fechaEnvio: '2026-05-20',
          version: 'reducida',
          editable: false,
          aclaracion: 'no-disponible',
          pdfDisponibleDesde: null,
        },
      ]);
    });

    it('sin declaraciones no consulta catálogos', async () => {
      declaracionModel.findAll.mockResolvedValue([]);
      await servicio.listar(7);
      expect(tipoModel.findAll).not.toHaveBeenCalled();
    });
  });

  describe('resumen()', () => {
    it('pasa por el control de acceso y devuelve el resumen', async () => {
      acceso.obtenerPropia.mockResolvedValue(declaracion({ obligado: false }));
      const resumen = await servicio.resumen(1, 7);
      expect(acceso.obtenerPropia).toHaveBeenCalledWith(1, 7);
      expect(resumen).toMatchObject({
        id: 1,
        obligado: false,
        editable: true,
        aclaracion: 'no-disponible',
        pdfDisponibleDesde: null,
        version: 'completa',
      });
    });

    it('propaga el 404 del control de acceso', async () => {
      acceso.obtenerPropia.mockRejectedValue(new Error('404'));
      await expect(servicio.resumen(1, 7)).rejects.toThrow('404');
    });
  });
});
