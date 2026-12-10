import { crearGrupo } from '../seccion/formulario-seccion';
import { CONFIG_SECCIONES } from './index';
import {
  PATRON_CP_EXTRANJERO,
  PATRON_NUM_SERIE_VEHICULO,
  PATRON_RFC_AMBOS,
  PATRON_RFC_FISICA,
  PATRON_RFC_MORAL,
  rangoAnioVehiculo,
} from './patrones';
import { CampoSeccion, todosLosCampos } from './tipos';

const campo = (clave: string, nombre: string): CampoSeccion =>
  todosLosCampos(CONFIG_SECCIONES[clave]).find((c) => c.nombre === nombre)!;

/** Errores del control `nombre` de la sección al capturar `valor` (como si lo escribiera la persona). */
function errores(clave: string, nombre: string, valor: unknown): Record<string, unknown> | null {
  const grupo = crearGrupo([campo(clave, nombre)]);
  grupo.controls[nombre].setValue(valor);
  return grupo.controls[nombre].errors;
}

describe('RFC: una sola regla', () => {
  it('persona física: 10 o 13 caracteres, con Ñ y &, sin distinguir mayúsculas', () => {
    for (const rfc of [
      'GOLM850312',
      'golm850312ab1',
      'ÑOLM850312AB1',
      '&OLM850312',
      'GOLM850312AB1',
    ]) {
      expect(PATRON_RFC_FISICA.test(rfc)).toBe(true);
    }
    for (const rfc of ['GOLM85031', 'GOLM850312A', 'GOLM850312AB', 'GOL850312AB1']) {
      expect(PATRON_RFC_FISICA.test(rfc)).toBe(false);
    }
  });

  it('persona moral: 12 caracteres, con Ñ y &', () => {
    for (const rfc of ['SIC150310QR5', 'sic150310qr5', 'ÑIC150310QR5', 'S&C150310QR5']) {
      expect(PATRON_RFC_MORAL.test(rfc)).toBe(true);
    }
    for (const rfc of ['SIC150310', 'SIC150310QR', 'GOLM850312AB1']) {
      expect(PATRON_RFC_MORAL.test(rfc)).toBe(false);
    }
  });

  it('ambos: física (10 o 13) o moral (12)', () => {
    for (const rfc of ['GOLM850312', 'SIC150310QR5', 'GOLM850312AB1']) {
      expect(PATRON_RFC_AMBOS.test(rfc)).toBe(true);
    }
    for (const rfc of ['GOLM850312AB', 'SIC15031', 'GOLM850312A']) {
      expect(PATRON_RFC_AMBOS.test(rfc)).toBe(false);
    }
  });

  it('adeudos.rfcCodeudor acepta 10, 12 y 13 y explica el formato', () => {
    for (const rfc of ['GOLM850312', 'SIC150310QR5', 'GOLM850312AB1', 'ÑOLM850312']) {
      expect(errores('adeudos', 'rfcCodeudor', rfc)).toBeNull();
    }
    expect(errores('adeudos', 'rfcCodeudor', 'GOLM850312AB')).not.toBeNull();
    expect(campo('adeudos', 'rfcCodeudor').mensajePatron).toContain('10 o 13 caracteres');
  });

  it('los RFC de física aceptan 10 y 13; los de moral, 12', () => {
    expect(errores('toma-decisiones', 'rfc', 'S&C150310QR5')).toBeNull();
    expect(errores('toma-decisiones', 'rfc', 'GOLM850312AB1')).not.toBeNull();
    expect(errores('representacion', 'rfcRepresentanteFisica', 'ÑOLM850312')).toBeNull();
    expect(errores('representacion', 'rfcRepresentanteFisica', 'ÑOLM850312AB')).not.toBeNull();
    expect(errores('bienes-inmuebles', 'rfcTerceroFisica', 'GOLM850312')).toBeNull();
  });
});

describe('código postal del extranjero', () => {
  it('acepta de 3 a 10 letras o números con espacio o guion', () => {
    for (const cp of ['AB1', 'ab1', 'SW1A 1AA', '75008', '1234567890', 'K1A-0B1']) {
      expect(PATRON_CP_EXTRANJERO.test(cp)).toBe(true);
    }
    for (const cp of ['AB', '12345678901', ' 1234', '1234-']) {
      expect(PATRON_CP_EXTRANJERO.test(cp)).toBe(false);
    }
  });

  it('los campos de CP extranjero admiten 3 y 10 caracteres y no más', () => {
    for (const [clave, nombre] of [
      ['pareja', 'extCodigoPostal'],
      ['dependientes', 'extCodigoPostal'],
      ['prestamo-comodato', 'extCodigoPostal'],
      ['bienes-inmuebles', 'codigoPostalExt'],
    ]) {
      expect(campo(clave, nombre).maxLength).toBe(10);
      expect(errores(clave, nombre, 'AB1')).toBeNull();
      expect(errores(clave, nombre, '1234567890')).toBeNull();
      expect(errores(clave, nombre, 'AB')).not.toBeNull();
      expect(errores(clave, nombre, '12345678901')).not.toBeNull();
      expect(campo(clave, nombre).mensajePatron).toBe(
        'El código postal del extranjero debe tener de 3 a 10 letras o números.',
      );
    }
  });
});

describe('extensión telefónica', () => {
  it('empleo.extension y empleo.otroExtension: de 1 a 6 dígitos', () => {
    for (const nombre of ['extension', 'otroExtension']) {
      expect(campo('empleo', nombre).maxLength).toBe(6);
      expect(errores('empleo', nombre, '1')).toBeNull();
      expect(errores('empleo', nombre, '123456')).toBeNull();
      expect(errores('empleo', nombre, '1234567')).not.toBeNull();
      expect(errores('empleo', nombre, '12a')).not.toBeNull();
      expect(campo('empleo', nombre).mensajePatron).toBe(
        'La extensión debe tener de 1 a 6 dígitos.',
      );
    }
  });
});

describe('año y número de serie del vehículo', () => {
  it('el rango va de 1900 al año actual + 1', () => {
    const { min, max } = rangoAnioVehiculo();
    expect(min).toBe(1900);
    expect(max).toBe(new Date().getFullYear() + 1);
  });

  it('vehiculos.ano y prestamo-comodato.vAno rechazan años fuera de rango', () => {
    const { min, max, mensaje } = rangoAnioVehiculo();
    for (const [clave, nombre] of [
      ['vehiculos', 'ano'],
      ['prestamo-comodato', 'vAno'],
    ]) {
      expect(errores(clave, nombre, min)).toBeNull();
      expect(errores(clave, nombre, max)).toBeNull();
      expect(errores(clave, nombre, String(max))).toBeNull();
      expect(errores(clave, nombre, min - 1)).toEqual({ rango: mensaje });
      expect(errores(clave, nombre, max + 1)).toEqual({ rango: mensaje });
      expect(errores(clave, nombre, 1000)).not.toBeNull();
    }
  });

  it('el número de serie tiene hasta 17 letras o números', () => {
    expect(PATRON_NUM_SERIE_VEHICULO.test('1hgcm82633a004352')).toBe(true);
    for (const [clave, nombre] of [
      ['vehiculos', 'numSerie'],
      ['prestamo-comodato', 'vNumSerie'],
    ]) {
      expect(campo(clave, nombre).maxLength).toBe(17);
      expect(errores(clave, nombre, 'A')).toBeNull();
      expect(errores(clave, nombre, '1HGCM82633A004352')).toBeNull();
      expect(errores(clave, nombre, 'AB 123')).not.toBeNull();
      expect(errores(clave, nombre, '1HGCM82633A0043521')).not.toBeNull();
    }
  });
});

describe('otros campos', () => {
  it('toma-decisiones.puestoRol es texto libre de hasta 255 caracteres', () => {
    const c = campo('toma-decisiones', 'puestoRol');
    expect(c.maxLength).toBe(255);
    expect(c.patron).toBeUndefined();
    expect(errores('toma-decisiones', 'puestoRol', 'Consejero 2 (suplente)')).toBeNull();
  });

  it('el front usa los mismos máximos que el backend', () => {
    expect(campo('datos-generales', 'correoInstitucional').maxLength).toBe(255);
    expect(campo('datos-generales', 'correoPersonal').maxLength).toBe(255);
    expect(campo('datos-generales', 'regimenEspecificar').maxLength).toBe(255);
    for (const nombre of ['calle', 'numExt', 'numInt', 'colonia']) {
      expect(campo('domicilio', nombre).maxLength).toBe(255);
    }
    for (const [clave, nombre] of [
      ['bienes-inmuebles', 'observaciones'],
      ['vehiculos', 'aclaraciones'],
      ['bienes-muebles', 'descripcionBien'],
      ['bienes-muebles', 'aclaraciones'],
      ['inversiones', 'aclaracionesObservaciones'],
    ]) {
      expect(campo(clave, nombre).maxLength).toBe(65535);
    }
  });
});
