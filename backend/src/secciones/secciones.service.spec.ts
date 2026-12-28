import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { TIPO_MOVIMIENTO } from '../declaracion/constantes';
import { SECCIONES } from '../declaracion/secciones.catalogo';
import { TurnosDeclaracionService } from '../declaracion/turnos-declaracion.service';
import { esVisible, SeccionesService } from './secciones.service';

const seccion = (clave: string) => SECCIONES.find((s) => s.clave === clave)!;
const ctx = (extra = {}) => ({
  tipoMovimientoId: TIPO_MOVIMIENTO.INICIAL as number | null,
  version: 'completa' as const,
  situacionPersonalId: 1 as number | null,
  ...extra,
});

describe('esVisible', () => {
  it('oculta el grupo patrimonial en intereses (tipo 5)', () => {
    const c = ctx({ tipoMovimientoId: TIPO_MOVIMIENTO.INTERESES });
    expect(esVisible(seccion('domicilio'), c)).toBe(false);
    expect(esVisible(seccion('viajes'), c)).toBe(true);
  });

  it('oculta las secciones solo completas en la versión reducida', () => {
    expect(
      esVisible(seccion('bienes-inmuebles'), ctx({ version: 'reducida' })),
    ).toBe(false);
    expect(esVisible(seccion('bienes-inmuebles'), ctx())).toBe(true);
  });

  it('respeta excluirEnTipos', () => {
    const c = ctx({ tipoMovimientoId: TIPO_MOVIMIENTO.MODIFICACION });
    expect(esVisible(seccion('fue-servidor-publico'), c)).toBe(false);
  });

  it('pareja solo con situación casado, concubinato o sociedad de convivencia', () => {
    for (const id of [2, 5, 6]) {
      expect(
        esVisible(seccion('pareja'), ctx({ situacionPersonalId: id })),
      ).toBe(true);
    }
    for (const id of [1, 3, 4, null]) {
      expect(
        esVisible(seccion('pareja'), ctx({ situacionPersonalId: id })),
      ).toBe(false);
    }
  });
});

describe('SeccionesService', () => {
  const declaracion = {
    id: 9,
    servidorPublicoId: 3,
    tipoMovimientoId: TIPO_MOVIMIENTO.INICIAL,
    nivelCargo: '30',
    fechaEnvio: null,
    estatusDeclaracionId: 1,
  };
  const acceso = { obtenerPropia: jest.fn(), obtenerEditable: jest.fn() };
  const servidorModel = { findByPk: jest.fn() };
  const datosModel = { findByPk: jest.fn() };
  const ningunoModel = {
    findAll: jest.fn(),
    count: jest.fn(),
    destroy: jest.fn(),
    findOrCreate: jest.fn(),
  };
  const datosGenerales = {
    clave: 'datos-generales',
    obtener: jest.fn(),
    guardar: jest.fn(),
    tieneDatos: jest.fn(),
  };
  // Manejador de prueba para una sección múltiple (aún no hay reales).
  const estudios = {
    clave: 'datos-curriculares',
    obtener: jest.fn(),
    crear: jest.fn(),
    actualizar: jest.fn(),
    baja: jest.fn(),
    existeRegistro: jest.fn(),
    tieneDatos: jest.fn(),
  };
  let service: SeccionesService;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new SeccionesService(
      acceso as never,
      [datosGenerales, estudios] as never,
      servidorModel as never,
      datosModel as never,
      ningunoModel as never,
      new TurnosDeclaracionService(),
    );
    acceso.obtenerPropia.mockResolvedValue(declaracion);
    acceso.obtenerEditable.mockResolvedValue(declaracion);
    datosModel.findByPk.mockResolvedValue({ situacionPersonalId: 1 });
    ningunoModel.findAll.mockResolvedValue([]);
    ningunoModel.count.mockResolvedValue(0);
    datosGenerales.tieneDatos.mockResolvedValue(false);
    estudios.tieneDatos.mockResolvedValue(false);
    datosGenerales.obtener.mockResolvedValue({ registros: [], catalogos: {} });
    estudios.obtener.mockResolvedValue({ registros: [], catalogos: {} });
  });

  describe('menu', () => {
    it('devuelve las 27 secciones en orden con estado, visibilidad y disponibilidad', async () => {
      datosGenerales.tieneDatos.mockResolvedValue(true);
      ningunoModel.findAll.mockResolvedValue([
        { seccion: 'datos-curriculares' },
      ]);
      const menu = await service.menu(9, 1);
      expect(menu.map((m) => m.clave)).toEqual(SECCIONES.map((s) => s.clave));
      const porClave = Object.fromEntries(menu.map((m) => [m.clave, m]));
      expect(porClave['datos-generales']).toMatchObject({
        estado: 'capturada',
        visible: true,
        disponible: true,
      });
      expect(porClave['datos-curriculares'].estado).toBe('ninguno');
      expect(porClave['domicilio']).toMatchObject({
        estado: 'pendiente',
        disponible: false,
      });
      expect(porClave['declaracion-fiscal'].estado).toBe('pendiente');
      // situación 1 (soltero): sin pareja
      expect(porClave['pareja'].visible).toBe(false);
    });

    it('en tipo 5 oculta lo patrimonial y en reducida lo solo completo', async () => {
      acceso.obtenerPropia.mockResolvedValue({
        ...declaracion,
        tipoMovimientoId: TIPO_MOVIMIENTO.INTERESES,
        nivelCargo: '10',
      });
      const menu = await service.menu(9, 1);
      expect(
        menu.filter((m) => m.grupo === 'patrimonial').every((m) => !m.visible),
      ).toBe(true);
      expect(menu.find((m) => m.clave === 'viajes')!.visible).toBe(true);
    });

    it('usa el nivel del padrón si la declaración no tiene', async () => {
      acceso.obtenerPropia.mockResolvedValue({
        ...declaracion,
        nivelCargo: null,
      });
      servidorModel.findByPk.mockResolvedValue({ nivelCargo: '5' });
      const menu = await service.menu(9, 1);
      expect(menu.find((m) => m.clave === 'bienes-inmuebles')!.visible).toBe(
        false,
      );
    });

    it('propaga el 404 de otro dueño', async () => {
      acceso.obtenerPropia.mockRejectedValue(new NotFoundException());
      await expect(service.menu(9, 2)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('detalle', () => {
    it('devuelve editable y ninguno', async () => {
      ningunoModel.count.mockResolvedValue(1);
      const d = await service.detalle(9, 1, 'datos-curriculares');
      expect(d).toMatchObject({
        clave: 'datos-curriculares',
        editable: true,
        ninguno: true,
        registros: [],
      });
    });

    it('404 si la clave no existe, no es visible o no hay manejador', async () => {
      await expect(service.detalle(9, 1, 'nada')).rejects.toThrow(
        'Sección no encontrada',
      );
      await expect(service.detalle(9, 1, 'pareja')).rejects.toThrow(
        'Sección no encontrada',
      );
      await expect(service.detalle(9, 1, 'domicilio')).rejects.toThrow(
        'Sección no disponible todavía',
      );
    });

    it('propaga el 404 de otro dueño', async () => {
      acceso.obtenerPropia.mockRejectedValue(new NotFoundException());
      await expect(
        service.detalle(9, 2, 'datos-generales'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('escrituras', () => {
    it('409 si la declaración ya se envió', async () => {
      acceso.obtenerEditable.mockRejectedValue(new ConflictException());
      await expect(
        service.guardar(9, 1, 'datos-generales', {}),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(datosGenerales.guardar).not.toHaveBeenCalled();
    });

    it('guarda una sección única y devuelve el detalle', async () => {
      const d = await service.guardar(9, 1, 'datos-generales', { a: 1 });
      expect(datosGenerales.guardar).toHaveBeenCalledWith(declaracion, {
        a: 1,
      });
      expect(d.clave).toBe('datos-generales');
    });

    it('rechaza crear en única y guardar en múltiple', async () => {
      await expect(
        service.crear(9, 1, 'datos-generales', {}),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        service.guardar(9, 1, 'datos-curriculares', {}),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('al crear un registro múltiple borra la marca ninguno', async () => {
      await service.crear(9, 1, 'datos-curriculares', { x: 1 });
      expect(estudios.crear).toHaveBeenCalled();
      expect(ningunoModel.destroy).toHaveBeenCalledWith({
        where: { declaracionId: 9, seccion: 'datos-curriculares' },
      });
    });

    it('actualiza y da de baja por id de registro', async () => {
      await service.actualizar(9, 1, 'datos-curriculares', 4, { x: 1 });
      expect(estudios.actualizar).toHaveBeenCalledWith(declaracion, 4, {
        x: 1,
      });
      await service.baja(9, 1, 'datos-curriculares', 4, { motivoBajaId: 1 });
      expect(estudios.baja).toHaveBeenCalledWith(declaracion, 4, {
        motivoBajaId: 1,
      });
    });
  });

  describe('declaración fiscal', () => {
    it('es disponible y toma su estado de FiscalService.capturada', async () => {
      const fiscal = { capturada: jest.fn().mockResolvedValue(true) };
      const conFiscal = new SeccionesService(
        acceso as never,
        [datosGenerales, estudios] as never,
        servidorModel as never,
        datosModel as never,
        ningunoModel as never,
        new TurnosDeclaracionService(),
        [],
        fiscal as never,
      );
      const menu = await conFiscal.menu(9, 1);
      const f = menu.find((m) => m.clave === 'declaracion-fiscal')!;
      expect(f).toMatchObject({ disponible: true, estado: 'capturada' });
      expect(fiscal.capturada).toHaveBeenCalledWith(9);
    });
  });

  describe('listas anidadas', () => {
    const empleos = {
      clave: 'datos-curriculares',
      sub: 'empleos',
      obtenerSub: jest.fn(),
      crearSub: jest.fn(),
      actualizarSub: jest.fn(),
      bajaSub: jest.fn(),
    };
    let conSub: SeccionesService;

    beforeEach(() => {
      conSub = new SeccionesService(
        acceso as never,
        [datosGenerales, estudios] as never,
        servidorModel as never,
        datosModel as never,
        ningunoModel as never,
        new TurnosDeclaracionService(),
        [empleos] as never,
      );
      estudios.existeRegistro.mockResolvedValue(true);
      empleos.obtenerSub.mockResolvedValue({ registros: [], catalogos: {} });
    });

    it('lee, crea, actualiza y da de baja con el padre y la declaración', async () => {
      await conSub.detalleSub(9, 1, 'datos-curriculares', 4, 'empleos');
      expect(empleos.obtenerSub).toHaveBeenCalledWith(declaracion, 4);
      await conSub.crearSub(9, 1, 'datos-curriculares', 4, 'empleos', { a: 1 });
      expect(empleos.crearSub).toHaveBeenCalledWith(declaracion, 4, { a: 1 });
      await conSub.actualizarSub(9, 1, 'datos-curriculares', 4, 'empleos', 7, {
        a: 2,
      });
      expect(empleos.actualizarSub).toHaveBeenCalledWith(declaracion, 4, 7, {
        a: 2,
      });
      await conSub.bajaSub(9, 1, 'datos-curriculares', 4, 'empleos', 7, {
        motivoBajaId: 2,
      });
      expect(empleos.bajaSub).toHaveBeenCalledWith(declaracion, 4, 7, {
        motivoBajaId: 2,
      });
    });

    it('404 si el padre no pertenece a la declaración (sin IDOR)', async () => {
      estudios.existeRegistro.mockResolvedValue(false);
      await expect(
        conSub.crearSub(9, 1, 'datos-curriculares', 999, 'empleos', {}),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(empleos.crearSub).not.toHaveBeenCalled();
    });

    it('404 si la sublista no está registrada', async () => {
      await expect(
        conSub.detalleSub(9, 1, 'datos-curriculares', 4, 'otra'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('409 al escribir en una declaración enviada', async () => {
      acceso.obtenerEditable.mockRejectedValue(new ConflictException());
      await expect(
        conSub.bajaSub(9, 1, 'datos-curriculares', 4, 'empleos', 7),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(empleos.bajaSub).not.toHaveBeenCalled();
    });
  });

  describe('lista anidada de una sección única (pareja)', () => {
    const pareja = {
      clave: 'pareja',
      obtener: jest.fn(),
      guardar: jest.fn(),
      existeRegistro: jest.fn(),
      tieneDatos: jest.fn(),
    };
    const empleos = {
      clave: 'pareja',
      sub: 'empleos',
      obtenerSub: jest.fn(),
      crearSub: jest.fn(),
      actualizarSub: jest.fn(),
      bajaSub: jest.fn(),
    };
    let conPareja: SeccionesService;

    beforeEach(() => {
      conPareja = new SeccionesService(
        acceso as never,
        [datosGenerales, pareja] as never,
        servidorModel as never,
        datosModel as never,
        ningunoModel as never,
        new TurnosDeclaracionService(),
        [empleos] as never,
      );
      // Casado: la sección de la pareja es visible.
      datosModel.findByPk.mockResolvedValue({ situacionPersonalId: 2 });
      pareja.existeRegistro.mockResolvedValue(true);
      empleos.obtenerSub.mockResolvedValue({ registros: [], catalogos: {} });
    });

    it('lee y crea empleos de la pareja', async () => {
      await expect(
        conPareja.detalleSub(9, 1, 'pareja', 5, 'empleos'),
      ).resolves.toMatchObject({ clave: 'pareja', sub: 'empleos' });
      expect(empleos.obtenerSub).toHaveBeenCalledWith(declaracion, 5);
      await conPareja.crearSub(9, 1, 'pareja', 5, 'empleos', { a: 1 });
      expect(pareja.existeRegistro).toHaveBeenCalledWith(declaracion, 5);
      expect(empleos.crearSub).toHaveBeenCalledWith(declaracion, 5, { a: 1 });
    });

    it('404 si la pareja no es de la declaración', async () => {
      pareja.existeRegistro.mockResolvedValue(false);
      await expect(
        conPareja.detalleSub(9, 1, 'pareja', 999, 'empleos'),
      ).rejects.toBeInstanceOf(NotFoundException);
      await expect(
        conPareja.crearSub(9, 1, 'pareja', 999, 'empleos', {}),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(empleos.obtenerSub).not.toHaveBeenCalled();
      expect(empleos.crearSub).not.toHaveBeenCalled();
    });
  });

  describe('marcarNinguno', () => {
    it('guarda la marca en una sección múltiple sin registros', async () => {
      await service.marcarNinguno(9, 1, 'datos-curriculares');
      expect(ningunoModel.findOrCreate).toHaveBeenCalledWith({
        where: { declaracionId: 9, seccion: 'datos-curriculares' },
      });
    });

    it('422 si ya tiene registros vigentes', async () => {
      estudios.tieneDatos.mockResolvedValue(true);
      await expect(
        service.marcarNinguno(9, 1, 'datos-curriculares'),
      ).rejects.toBeInstanceOf(UnprocessableEntityException);
      expect(ningunoModel.findOrCreate).not.toHaveBeenCalled();
    });

    it('no aplica a secciones únicas', async () => {
      await expect(
        service.marcarNinguno(9, 1, 'datos-generales'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('409 si ya se envió', async () => {
      acceso.obtenerEditable.mockRejectedValue(new ConflictException());
      await expect(
        service.marcarNinguno(9, 1, 'datos-curriculares'),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('quitarNinguno', () => {
    it('borra la marca de una sección múltiple', async () => {
      await service.quitarNinguno(9, 1, 'datos-curriculares');
      expect(ningunoModel.destroy).toHaveBeenCalledWith({
        where: { declaracionId: 9, seccion: 'datos-curriculares' },
      });
    });

    it('no aplica a secciones únicas', async () => {
      await expect(
        service.quitarNinguno(9, 1, 'datos-generales'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('guardados simultáneos', () => {
    // Guarda como los manejadores reales: consulta y después crea o actualiza.
    const conEspera = () => new Promise((r) => setImmediate(r));
    let filas: unknown[];
    let creadas: number;
    let actualizadas: number;

    beforeEach(() => {
      filas = [];
      creadas = 0;
      actualizadas = 0;
      datosGenerales.guardar.mockImplementation(async (_d, body) => {
        const habia = filas.length > 0;
        await conEspera();
        if (habia) actualizadas++;
        else {
          creadas++;
          filas.push(body);
        }
      });
      estudios.crear.mockImplementation(async (_d, body) => {
        await conEspera();
        filas.push(body);
      });
    });

    it('sección única vacía: una alta y una actualización', async () => {
      await Promise.all([
        service.guardar(9, 1, 'datos-generales', { a: 1 }),
        service.guardar(9, 1, 'datos-generales', { a: 1 }),
      ]);
      expect([creadas, actualizadas]).toEqual([1, 1]);
    });

    it('dos altas idénticas crean un registro y responden lo mismo', async () => {
      const [a, b] = await Promise.all([
        service.crear(9, 1, 'datos-curriculares', { a: 1 }),
        service.crear(9, 1, 'datos-curriculares', { a: 1 }),
      ]);
      expect(filas).toHaveLength(1);
      expect(b).toBe(a);
      // Ya terminada la primera, otra igual sí se crea.
      await service.crear(9, 1, 'datos-curriculares', { a: 1 });
      expect(filas).toHaveLength(2);
    });

    it('con distinto contenido o usuario se crean las dos', async () => {
      await Promise.all([
        service.crear(9, 1, 'datos-curriculares', { a: 1 }),
        service.crear(9, 1, 'datos-curriculares', { a: 2 }),
        service.crear(9, 2, 'datos-curriculares', { a: 1 }),
      ]);
      expect(filas).toHaveLength(3);
    });

    it('otra declaración no espera', async () => {
      acceso.obtenerEditable.mockImplementation((id: number) =>
        Promise.resolve({ ...declaracion, id }),
      );
      datosGenerales.guardar.mockImplementation((d: { id: number }) =>
        d.id === 9 ? new Promise(() => undefined) : Promise.resolve(),
      );
      void service.guardar(9, 1, 'datos-generales', {});
      await expect(
        service.guardar(10, 1, 'datos-generales', {}),
      ).resolves.toMatchObject({ clave: 'datos-generales' });
    });
  });
});
