import { camposOcultos } from '../seccion/formulario-seccion';
import { CONFIG_SECCIONES } from './index';
import { CampoSeccion, todosLosCampos } from './tipos';

// Condicionales de las secciones comparados con el JS del Declaranet anterior (P13, P6, P7, P8).
const campos = (clave: string) => todosLosCampos(CONFIG_SECCIONES[clave]);
const ocultos = (clave: string, valores: Record<string, unknown>, tipo: number | null = 1) =>
  camposOcultos(campos(clave), valores, tipo);
const campoDe = (clave: string, nombre: string): CampoSeccion =>
  campos(clave).find((c) => c.nombre === nombre)!;

describe('paridad con el sistema viejo', () => {
  it('formas de adquisición 3, 4 y 5 no piden pago, valor ni moneda; las demás (y vacío) sí', () => {
    for (const [clave, nombres] of [
      ['bienes-inmuebles', ['formaPagoId', 'valorAdquisicion', 'tipoMonedaId']],
      ['bienes-muebles', ['formaPagoId', 'valorAdquisicion', 'tipoMonedaId']],
      ['vehiculos', ['formaPagoId', 'valorAdquisicion', 'tipoMonedaId']],
    ] as const) {
      const sinPago = ocultos(clave, { formaAdquisicionId: 4 });
      const conPago = ocultos(clave, { formaAdquisicionId: 7 });
      const vacia = ocultos(clave, {});
      for (const n of nombres) {
        const existe = campos(clave).some((c) => c.nombre === n);
        if (!existe) continue;
        expect(sinPago.has(n)).toBe(true);
        expect(conPago.has(n)).toBe(false);
        expect(vacia.has(n)).toBe(false);
      }
    }
  });

  it('inmuebles: solo el terreno (8) no tiene superficie de construcción', () => {
    expect(ocultos('bienes-inmuebles', { tipoInmuebleId: 8 }).has('superficieConstruccion')).toBe(
      true,
    );
    for (const id of [1, 7, 9, null]) {
      expect(
        ocultos('bienes-inmuebles', { tipoInmuebleId: id }).has('unidadMedidaConstruccionId'),
      ).toBe(false);
    }
  });

  it('muebles: la descripción sale con cualquier tipo salvo «otros» (6), que pide «Especifique»', () => {
    expect(ocultos('bienes-muebles', { tipoBienId: 6 }).has('descripcionBien')).toBe(true);
    expect(ocultos('bienes-muebles', { tipoBienId: 6 }).has('especifique')).toBe(false);
    expect(ocultos('bienes-muebles', { tipoBienId: 2 }).has('descripcionBien')).toBe(false);
    expect(ocultos('bienes-muebles', { tipoBienId: 2 }).has('especifique')).toBe(true);
  });

  it('ingresos: el dato de apoyo aparece y es obligatorio solo si el monto tiene valor', () => {
    const pares: [string, string][] = [
      ['ingresoPorActividadIce', 'nombreRazonSocial'],
      ['ingresoPorActividadIce', 'tipoDeNegocio'],
      ['ingresoPorActividadFinanciera', 'tipoDeInstrumento'],
      ['ingresoPorServiciosProfesionales', 'tipoDeServicio'],
      ['ingresoEnajenacion', 'tipoBienEnajenadoId'],
      ['ingresoOtros', 'tipoDeIngreso'],
    ];
    for (const [monto, dependiente] of pares) {
      expect(ocultos('ingresos', {}, 3).has(dependiente)).toBe(true);
      expect(ocultos('ingresos', { [monto]: '' }, 3).has(dependiente)).toBe(true);
      expect(ocultos('ingresos', { [monto]: '1500' }, 3).has(dependiente)).toBe(false);
      expect(campoDe('ingresos', dependiente).requerido).toBe(true);
    }
    // «Especifique» del instrumento: monto con valor y tipo «otros» (7).
    expect(
      ocultos('ingresos', { ingresoPorActividadFinanciera: '1', tipoDeInstrumento: 7 }, 3).has(
        'especifiqueInstrumento',
      ),
    ).toBe(false);
    expect(
      ocultos('ingresos', { ingresoPorActividadFinanciera: '', tipoDeInstrumento: 7 }, 3).has(
        'especifiqueInstrumento',
      ),
    ).toBe(true);
  });

  it('fue servidor público: igual que ingresos, dentro del grupo «Sí»', () => {
    const si = { fueServidorPublico: 1 };
    expect(ocultos('fue-servidor-publico', si).has('tipoDeNegocio')).toBe(true);
    expect(
      ocultos('fue-servidor-publico', { ...si, ingresoPorActividadIce: '10' }).has('tipoDeNegocio'),
    ).toBe(false);
    expect(
      ocultos('fue-servidor-publico', {
        fueServidorPublico: 0,
        ingresoPorActividadIce: '10',
      }).has('tipoDeNegocio'),
    ).toBe(true);
    expect(campoDe('fue-servidor-publico', 'tipoDeBienId').requerido).toBe(true);
  });

  it('apoyos: cualquier forma de recepción distinta de monetario es en especie', () => {
    expect(ocultos('apoyos-publicos', { formaRecepcionId: 2 }).has('especifiqueEspecie')).toBe(
      false,
    );
    expect(ocultos('apoyos-publicos', { formaRecepcionId: 1 }).has('especifiqueEspecie')).toBe(
      true,
    );
    expect(ocultos('apoyos-publicos', {}).has('especifiqueEspecie')).toBe(true);
    expect(ocultos('apoyos-publicos', { formaRecepcionId: 1 }).has('tipoDeMonedaId')).toBe(false);
  });

  it('representación: el país sale con cualquier lugar distinto de México', () => {
    expect(ocultos('representacion', { lugarUbicaId: 2 }).has('paisId')).toBe(false);
    expect(ocultos('representacion', { lugarUbicaId: 1 }).has('paisId')).toBe(true);
    expect(ocultos('representacion', {}).has('paisId')).toBe(true);
    expect(ocultos('representacion', { lugarUbicaId: 1 }).has('entidadId')).toBe(false);
  });

  it('datos curriculares: sin carrera en primaria a bachillerato; sin documento si está cursando', () => {
    for (const nivel of [1, 2, 3]) {
      expect(ocultos('datos-curriculares', { nivelId: nivel }).has('carreraArea')).toBe(true);
    }
    expect(ocultos('datos-curriculares', { nivelId: 5 }).has('carreraArea')).toBe(false);
    expect(ocultos('datos-curriculares', { estatusId: 1 }).has('documentoId')).toBe(true);
    expect(ocultos('datos-curriculares', { estatusId: 1 }).has('fechaDocumento')).toBe(true);
    for (const estatus of [2, 3]) {
      expect(ocultos('datos-curriculares', { estatusId: estatus }).has('documentoId')).toBe(false);
    }
  });

  it('experiencia laboral: fechas y lugar con cualquier ámbito (también el 4); función solo en 1-3', () => {
    for (const ambito of [1, 2, 3, 4]) {
      const o = ocultos('experiencia-laboral', { ambitoSectorId: ambito });
      expect(o.has('fechaIngreso')).toBe(false);
      expect(o.has('fechaEgreso')).toBe(false);
      expect(o.has('lugaresUbicacionId')).toBe(false);
      expect(o.has('funcionPrincipal')).toBe(ambito === 4);
    }
    const cuatro = ocultos('experiencia-laboral', { ambitoSectorId: 4 });
    expect(cuatro.has('entePublico')).toBe(true);
    expect(cuatro.has('nombreEmpresa')).toBe(true);
    const sin = ocultos('experiencia-laboral', {});
    expect(sin.has('fechaIngreso')).toBe(true);
    expect(sin.has('lugaresUbicacionId')).toBe(true);
  });

  it('la etiqueta del saldo cambia por tipo de movimiento en inversiones y adeudos', () => {
    const inv = campoDe('inversiones', 'saldoALaFecha');
    expect(inv.etiquetaPorTipo?.[1]).toBe('Saldo a la fecha de ingreso: *');
    expect(inv.etiquetaPorTipo?.[2]).toBe('Saldo a la fecha de ingreso: *');
    expect(inv.etiquetaPorTipo?.[3]).toBe('Saldo al 31 de diciembre del año anterior: *');
    expect(inv.etiqueta).toBe('Saldo a la fecha de conclusión: *');
    const ade = campoDe('adeudos', 'saldoInsoluto');
    expect(ade.etiquetaPorTipo?.[1]).toBe('Saldo insoluto (a la fecha de ingreso): *');
    expect(ade.etiquetaPorTipo?.[3]).toBe(
      'Saldo insoluto (al 31 de diciembre del año inmediato anterior): *',
    );
    expect(ade.etiqueta).toBe('Saldo insoluto (a la fecha de conclusión): *');
    // El texto del saldo ya no va en las instrucciones.
    expect(CONFIG_SECCIONES['inversiones'].instruccionesPorTipo?.[3]).not.toMatch(/Saldo al 31/);
  });

  it('solo ingresos, inversiones y donativos admiten centavos (DOUBLE); los demás montos son enteros', () => {
    const conCentavos = new Set(['ingresos', 'inversiones', 'donativos']);
    for (const [clave, config] of Object.entries(CONFIG_SECCIONES)) {
      for (const campo of todosLosCampos(config)) {
        if (campo.tipo !== 'moneda') continue;
        expect(!!campo.enteros, `${clave}.${campo.nombre}`).toBe(!conCentavos.has(clave));
      }
    }
    expect(campoDe('donativos', 'montoDonativo').tipo).toBe('moneda');
    for (const [clave, nombre] of [
      ['bienes-inmuebles', 'valorAdquisicion'],
      ['bienes-muebles', 'valorAdquisicion'],
      ['vehiculos', 'valor'],
    ] as const) {
      expect(campoDe(clave, nombre).enteros).toBe(true);
    }
  });

  it('la moneda empieza en MXN (101) en muebles, donativos y viajes', () => {
    expect(campoDe('bienes-muebles', 'tipoMonedaId').valorInicial).toBe(101);
    expect(campoDe('donativos', 'tipoMondedaId').valorInicial).toBe(101);
    expect(campoDe('viajes', 'tipoMonedaId').valorInicial).toBe(101);
  });

  it('las secciones con resaltado por titular lo condicionan al titular distinto del declarante', () => {
    const titulares: Record<string, string> = {
      adeudos: 'titularAdeudoId',
      'bienes-inmuebles': 'titularId',
      'bienes-muebles': 'titularBienId',
      inversiones: 'titularInversionId',
      representacion: 'titularId',
      vehiculos: 'titularId',
      'toma-decisiones': 'tipoRelacionesId',
    };
    for (const [clave, titular] of Object.entries(titulares)) {
      expect(CONFIG_SECCIONES[clave].privadoSi).toEqual({
        campo: titular,
        noVacio: true,
        distintoDe: [1],
      });
    }
  });
});
