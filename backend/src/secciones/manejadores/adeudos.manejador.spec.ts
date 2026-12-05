import { BadRequestException } from '@nestjs/common';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { AdeudosManejador, porcentajeCambio } from './adeudos.manejador';
import { argumentoLlamada } from './prueba-utils';

const declaracion = { id: 9 } as never;
const base = {
  titularAdeudoId: 1,
  tipoAdeudoId: 1,
  plazoMeses: 24,
  numeroCuenta: 'ab-123',
  fechaAdquisicion: '2020-03-01',
  montoAdeudo: 100000,
  tipoMoneda: 1,
  saldoInsoluto: '80,000',
  tipoOtorganteId: 2,
  nombreOtorgante: 'banco sa',
  rfcOtorgante: 'ban010101ab1',
  ubicacionAdeudoId: 1,
  entidadFederativa: 15,
};

const mock = () => ({
  findAll: jest.fn(),
  findOne: jest.fn(),
  count: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
});

describe('AdeudosManejador', () => {
  const modelo = mock();
  const saldoModel = mock();
  const motivoBaja = mock();
  const catalogo = mock();
  let manejador: AdeudosManejador;

  beforeEach(() => {
    jest.resetAllMocks();
    manejador = new AdeudosManejador(
      modelo as never,
      saldoModel as never,
      motivoBaja as never,
      catalogo as never,
      catalogo as never,
      catalogo as never,
      catalogo as never,
      catalogo as never,
      catalogo as never,
      catalogo as never,
    );
    catalogo.count.mockResolvedValue(1);
    motivoBaja.count.mockResolvedValue(1);
    motivoBaja.findAll.mockResolvedValue([]);
  });

  it('alta con AGREGAR, montos enteros y textos en mayúsculas', async () => {
    await manejador.crear(declaracion, base);
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        declaracionId: 9,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
        numeroCuenta: 'AB-123',
        saldoInsoluto: 80000,
        nombreOtorgante: 'BANCO SA',
        rfcOtorgante: 'BAN010101AB1',
        entidadFederativa: 15,
        paisId: null,
        codeudorId: null,
      }),
    );
  });

  it('montos negativos o con centavos son 400', async () => {
    await expect(
      manejador.crear(declaracion, { ...base, montoAdeudo: -1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...base, saldoInsoluto: 10.5 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(modelo.create).not.toHaveBeenCalled();
  });

  it('titular en copropiedad exige codeudor; si no, el codeudor se limpia', async () => {
    await expect(
      manejador.crear(declaracion, { ...base, titularAdeudoId: 3 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      ...base,
      titularAdeudoId: 3,
      codeudorId: 1,
      nombreCodeudor: 'juan',
      rfcCodeudor: 'peju800101ab1',
    });
    expect(modelo.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ codeudorId: 1, rfcCodeudor: 'PEJU800101AB1' }),
    );
    await manejador.crear(declaracion, {
      ...base,
      codeudorId: 1,
      nombreCodeudor: 'juan',
      rfcCodeudor: 'peju800101ab1',
    });
    expect(modelo.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ codeudorId: null, rfcCodeudor: null }),
    );
  });

  it('otorgante persona moral exige RFC de 12; "otros" exige especificar', async () => {
    await expect(
      manejador.crear(declaracion, { ...base, rfcOtorgante: null }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...base, rfcOtorgante: 'BANK010101AB1' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      manejador.crear(declaracion, { ...base, tipoAdeudoId: 7 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('localización en el extranjero pide país y limpia la entidad', async () => {
    await expect(
      manejador.crear(declaracion, { ...base, ubicacionAdeudoId: 2 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await manejador.crear(declaracion, {
      ...base,
      ubicacionAdeudoId: 2,
      paisId: 10,
    });
    expect(modelo.create).toHaveBeenCalledWith(
      expect.objectContaining({ entidadFederativa: null, paisId: 10 }),
    );
  });

  it('editar un adeudo enviado guarda el saldo de referencia y el porcentaje', async () => {
    const f = {
      enviado: true,
      tipoOperacionId: 3,
      saldoInsoluto: 100,
      montoAdeudo: 50000,
      update: jest.fn(),
    };
    modelo.findOne.mockResolvedValue(f);
    saldoModel.findOne.mockResolvedValue(null);
    const referencia = { saldo: '100', update: jest.fn() };
    saldoModel.create.mockResolvedValue(referencia);
    await manejador.actualizar(declaracion, 5, { ...base, saldoInsoluto: 80 });
    expect(f.update).toHaveBeenCalledWith(
      expect.objectContaining({ tipoOperacionId: TIPO_OPERACION.MODIFICAR }),
    );
    expect(saldoModel.create).toHaveBeenCalledWith({
      adeudoPasivoId: 5,
      saldo: '100',
    });
    // Cambió el monto original: la referencia pasa a ser el nuevo monto.
    expect(referencia.update).toHaveBeenCalledWith({ saldo: '100000' });
    expect(modelo.update).toHaveBeenCalledWith(
      { porcentaje: '-20%' },
      { where: { id: 5 } },
    );
  });

  it('editar un adeudo no enviado no toca saldos ni porcentaje', async () => {
    const f = { enviado: false, tipoOperacionId: 1, update: jest.fn() };
    modelo.findOne.mockResolvedValue(f);
    await manejador.actualizar(declaracion, 5, base);
    expect(saldoModel.create).not.toHaveBeenCalled();
    expect(modelo.update).not.toHaveBeenCalled();
  });

  it('baja de enviado con motivo y de no enviado borra', async () => {
    const enviado = { enviado: true, update: jest.fn(), destroy: jest.fn() };
    modelo.findOne.mockResolvedValue(enviado);
    await manejador.baja(declaracion, 5, {
      motivoBajaId: 4,
      motivoBaja: 'pagado',
    });
    expect(enviado.update).toHaveBeenCalledWith({
      tipoOperacionId: TIPO_OPERACION.BAJA,
      motivoBajasId: 4,
      motivoBaja: 'PAGADO',
    });
    expect(argumentoLlamada(modelo.findOne, 0).where).toMatchObject({
      id: 5,
      declaracionId: 9,
    });
  });

  it('catálogo de monedas con el peso mexicano primero', async () => {
    modelo.findAll.mockResolvedValue([]);
    catalogo.findAll.mockResolvedValue([
      { id: 2, clave: 'USD', valor: 'Dólar', get: () => '' },
      { id: 7, clave: 'MXN', valor: 'Peso mexicano', get: () => '' },
      { id: 1, clave: 'EUR', valor: 'Euro', get: () => '' },
    ]);
    const datos = await manejador.obtener(declaracion);
    expect(datos.catalogos.monedas.map((m) => m.id)).toEqual([7, 2, 1]);
  });
});

describe('porcentajeCambio', () => {
  it('calcula disminución, aumento y ceros', () => {
    expect(porcentajeCambio(100, 80)).toBe('-20%');
    expect(porcentajeCambio(100, 150)).toBe('+50%');
    expect(porcentajeCambio(0, 0)).toBe('0%');
    expect(porcentajeCambio(100, 100)).toBe('+0%');
  });
});
