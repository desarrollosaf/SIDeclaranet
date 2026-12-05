import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { IsInt, IsOptional } from 'class-validator';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { ManejadorSubTabla } from './manejador-sub-tabla.base';
import { FilaSeccion, ManejadorTabla } from './manejador-tabla.base';
import { argumentoLlamada } from './prueba-utils';

class PruebaDto {
  @IsInt() cantidad!: number;
  @IsInt() precio!: number;
  @IsOptional() @IsInt() total?: number;
}

const declaracion = { id: 9 } as never;

const modelo = {
  findAll: jest.fn(),
  findOne: jest.fn(),
  count: jest.fn(),
  create: jest.fn(),
};
const motivoModel = { findAll: jest.fn(), count: jest.fn() };

// Sección múltiple de prueba con motivo de baja y total calculado en el servidor.
class Prueba extends ManejadorTabla<FilaSeccion> {
  readonly clave = 'bienes-muebles' as const;
  protected readonly modelo = modelo as never;
  protected readonly clase = PruebaDto;
  protected readonly motivoBajaModel = motivoModel as never;
  protected filtro(d: { id: number }) {
    return { declaracionId: d.id };
  }
  protected columnas(dto: object) {
    const d = dto as PruebaDto;
    // Un cliente malicioso manda total; la base lo recalcula en antesDeGuardar.
    return Promise.resolve({
      cantidad: d.cantidad,
      precio: d.precio,
      total: d.total ?? 0,
    });
  }
  protected antesDeGuardar(v: Record<string, unknown>) {
    return { ...v, total: Number(v.cantidad) * Number(v.precio) };
  }
  protected registro() {
    return {};
  }
  protected catalogos() {
    return Promise.resolve({});
  }
}

// Sublista de prueba: filtra por padre.
class PruebaSub extends ManejadorSubTabla<FilaSeccion> {
  readonly clave = 'pareja' as const;
  readonly sub = 'empleos';
  protected readonly modelo = modelo as never;
  protected readonly clase = PruebaDto;
  protected filtro(d: { id: number }, padreId?: number) {
    return { declaracionId: d.id, parejaId: padreId };
  }
  protected columnas(dto: object) {
    return Promise.resolve({ ...(dto as PruebaDto) });
  }
  protected registro() {
    return {};
  }
  protected catalogos() {
    return Promise.resolve({});
  }
}

const fila = (extra = {}) => ({
  id: 4,
  enviado: false,
  tipoOperacionId: TIPO_OPERACION.AGREGAR,
  update: jest.fn(),
  destroy: jest.fn(),
  ...extra,
});

describe('ManejadorTabla (motivo de baja, calculados, sublistas)', () => {
  const m = new Prueba();
  beforeEach(() => jest.resetAllMocks());

  it('obtener incluye enviado, tipo de operación y el catálogo motivosBaja', async () => {
    modelo.findAll.mockResolvedValue([fila({ enviado: true })]);
    motivoModel.findAll.mockResolvedValue([
      { get: (k: string) => (k === 'id' ? 1 : 'VENTA') },
    ]);
    const datos = await m.obtener(declaracion);
    expect(datos.registros[0]).toMatchObject({
      id: 4,
      enviado: true,
      tipoOperacionId: 1,
    });
    expect(datos.catalogos['motivosBaja']).toEqual([
      { id: 1, nombre: 'VENTA' },
    ]);
  });

  it('baja de registro enviado exige motivo (400 sin él)', async () => {
    modelo.findOne.mockResolvedValue(fila({ enviado: true }));
    await expect(m.baja(declaracion, 4)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(m.baja(declaracion, 4, {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('400 si el motivo no existe en el catálogo', async () => {
    modelo.findOne.mockResolvedValue(fila({ enviado: true }));
    motivoModel.count.mockResolvedValue(0);
    await expect(
      m.baja(declaracion, 4, { motivoBajaId: 99 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('motivo "otro" (4) exige especificar', async () => {
    modelo.findOne.mockResolvedValue(fila({ enviado: true }));
    motivoModel.count.mockResolvedValue(1);
    await expect(
      m.baja(declaracion, 4, { motivoBajaId: 4 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('guarda tipo BAJA con motivo y texto en mayúsculas', async () => {
    const f = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    motivoModel.count.mockResolvedValue(1);
    await m.baja(declaracion, 4, { motivoBajaId: 4, motivoBaja: ' regalo ' });
    expect(f.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajasId: 4,
      motivoBaja: 'REGALO',
    });
  });

  it('con motivo distinto de "otro" limpia el texto', async () => {
    const f = fila({ enviado: true });
    modelo.findOne.mockResolvedValue(f);
    motivoModel.count.mockResolvedValue(1);
    await m.baja(declaracion, 4, { motivoBajaId: 1, motivoBaja: 'x' });
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ motivoBajasId: 1, motivoBaja: null }),
    );
  });

  it('registro no enviado: borrado lógico sin pedir motivo', async () => {
    const f = fila();
    modelo.findOne.mockResolvedValue(f);
    await m.baja(declaracion, 4);
    expect(f.destroy).toHaveBeenCalled();
    expect(motivoModel.count).not.toHaveBeenCalled();
  });

  it('antesDeGuardar recalcula el total aunque el cliente mande otro', async () => {
    await m.crear(declaracion, { cantidad: 3, precio: 10, total: 1 });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({ total: 30, declaracionId: 9 }),
    );
  });

  it('existeRegistro filtra por la declaración y vigentes', async () => {
    modelo.count.mockResolvedValue(0);
    expect(await m.existeRegistro(declaracion, 5)).toBe(false);
    const where = argumentoLlamada(modelo.count, 0).where;
    expect(where).toMatchObject({ declaracionId: 9, id: 5 });
    expect(where[Op.or]).toBeDefined();
  });
});

describe('ManejadorSubTabla', () => {
  const s = new PruebaSub();
  beforeEach(() => jest.resetAllMocks());

  it('filtra por declaración y por padre al listar, buscar y crear', async () => {
    modelo.findAll.mockResolvedValue([]);
    await s.obtenerSub(declaracion, 3);
    expect(argumentoLlamada(modelo.findAll, 0).where).toMatchObject({
      declaracionId: 9,
      parejaId: 3,
    });

    modelo.findOne.mockResolvedValue(null);
    await expect(
      s.actualizarSub(declaracion, 3, 77, { cantidad: 1, precio: 1 }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(argumentoLlamada(modelo.findOne, 0).where).toMatchObject({
      id: 77,
      declaracionId: 9,
      parejaId: 3,
    });

    await s.crearSub(declaracion, 3, { cantidad: 1, precio: 1 });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({ parejaId: 3, tipoOperacionId: 1 }),
    );
  });

  it('baja de un hijo de otro padre responde 404', async () => {
    modelo.findOne.mockResolvedValue(null);
    await expect(s.bajaSub(declaracion, 3, 8)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
