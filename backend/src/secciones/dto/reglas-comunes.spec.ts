import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AdeudoDto } from './adeudos.dto';
import { BienInmuebleDto } from './bienes-inmuebles.dto';
import { ClientePrincipalDto } from './clientes-principales.dto';
import { DonativoDto } from './donativos.dto';
import { EmpleoDto } from './empleo.dto';
import { PrestamoComodatoDto } from './prestamo-comodato.dto';
import { TomaDecisionesDto } from './toma-decisiones.dto';
import {
  CP_EXTRANJERO,
  NUM_SERIE_VEHICULO,
  RFC_AMBOS,
  RFC_FISICA,
  RFC_MORAL,
} from './validadores';
import { anioActual } from './validadores-patrimonial';
import { VehiculoDto } from './vehiculos.dto';

/** Mensajes de error del campo `propiedad` de `clase` para el valor dado. */
async function mensajes<T extends object>(
  clase: new () => T,
  propiedad: string,
  valor: unknown,
): Promise<string[]> {
  const errores = await validate(
    plainToInstance(clase, { [propiedad]: valor }),
  );
  return errores
    .filter((e) => e.property === propiedad)
    .flatMap((e) => Object.values(e.constraints ?? {}));
}

describe('montos: enteros (columnas INT) frente a centavos (DOUBLE)', () => {
  it('valor de inmuebles y vehículos rechaza decimales y acepta enteros', async () => {
    for (const [clase, prop] of [
      [BienInmuebleDto, 'valorAdquisicion'],
      [VehiculoDto, 'valor'],
    ] as [new () => object, string][]) {
      expect(await mensajes(clase, prop, 1500.5)).not.toEqual([]);
      expect(await mensajes(clase, prop, '1,500.50')).not.toEqual([]);
      expect(await mensajes(clase, prop, 1500)).toEqual([]);
      expect(await mensajes(clase, prop, '1,500')).toEqual([]);
    }
  });

  it('el monto del donativo acepta centavos pero no más de 2 decimales', async () => {
    expect(await mensajes(DonativoDto, 'montoDonativo', 1500.5)).toEqual([]);
    expect(await mensajes(DonativoDto, 'montoDonativo', '1,500.25')).toEqual(
      [],
    );
    expect(await mensajes(DonativoDto, 'montoDonativo', 1.234)).not.toEqual([]);
  });

  it('el saldo del adeudo rechaza decimales', async () => {
    expect(await mensajes(AdeudoDto, 'montoAdeudo', 10.5)).not.toEqual([]);
    expect(await mensajes(AdeudoDto, 'montoAdeudo', 10)).toEqual([]);
  });
});

describe('RFC: una sola regla', () => {
  it('persona física: 10 o 13 caracteres, con Ñ y &', () => {
    for (const rfc of [
      'GOLM850312',
      'GOLM850312AB1',
      'ÑOLM850312',
      'ÑOLM850312AB1',
      '&OLM850312AB1',
    ]) {
      expect(RFC_FISICA.test(rfc)).toBe(true);
    }
    for (const rfc of [
      'GOLM85031',
      'GOLM850312A',
      'GOLM850312AB',
      'GOLM850312AB12',
      'GOL850312AB1',
    ]) {
      expect(RFC_FISICA.test(rfc)).toBe(false);
    }
  });

  it('persona moral: 12 caracteres, con Ñ y &', () => {
    for (const rfc of ['SIC150310QR5', 'ÑIC150310QR5', 'S&C150310QR5']) {
      expect(RFC_MORAL.test(rfc)).toBe(true);
    }
    for (const rfc of [
      'SIC150310',
      'SIC150310QR',
      'SIC150310QR55',
      'GOLM850312AB1',
    ]) {
      expect(RFC_MORAL.test(rfc)).toBe(false);
    }
  });

  it('ambos: física (10 o 13) o moral (12)', () => {
    for (const rfc of [
      'GOLM850312',
      'SIC150310QR5',
      'GOLM850312AB1',
      'Ñ&LM850312',
    ]) {
      expect(RFC_AMBOS.test(rfc)).toBe(true);
    }
    for (const rfc of ['GOLM850312AB', 'GOLM850312A', 'SIC15031']) {
      expect(RFC_AMBOS.test(rfc)).toBe(false);
    }
  });

  it('los campos que admiten ambos aceptan 10, 12 y 13 y explican el formato al fallar', async () => {
    for (const rfc of ['GOLM850312', 'SIC150310QR5', 'GOLM850312AB1']) {
      expect(await mensajes(ClientePrincipalDto, 'rfc', rfc)).toEqual([]);
      expect(await mensajes(AdeudoDto, 'rfcCodeudor', rfc)).toEqual([]);
      expect(await mensajes(AdeudoDto, 'rfcOtorgante', rfc)).toEqual([]);
    }
    const [mensaje] = await mensajes(AdeudoDto, 'rfcCodeudor', 'GOLM850312AB');
    expect(mensaje).toContain('10 o 13 caracteres');
    expect(mensaje).toContain('12');
  });

  it('el RFC de física del cliente acepta 10 y 13, el de moral solo 12', async () => {
    expect(
      await mensajes(ClientePrincipalDto, 'rfcCliente', 'GOLM850312'),
    ).toEqual([]);
    expect(
      await mensajes(ClientePrincipalDto, 'rfcCliente', 'GOLM850312AB1'),
    ).toEqual([]);
    expect(
      await mensajes(ClientePrincipalDto, 'rfcCliente', 'GOLM850312AB'),
    ).toHaveLength(1);
    expect(
      await mensajes(ClientePrincipalDto, 'rfcClienteMoral', 'ÑIC150310QR5'),
    ).toEqual([]);
    expect(
      await mensajes(ClientePrincipalDto, 'rfcClienteMoral', 'SIC150310'),
    ).toHaveLength(1);
  });
});

describe('código postal del extranjero', () => {
  it('acepta de 3 a 10 letras o números con espacio o guion', () => {
    for (const cp of ['AB1', 'SW1A 1AA', '75008', '1234567890', 'K1A-0B1']) {
      expect(CP_EXTRANJERO.test(cp)).toBe(true);
    }
    for (const cp of ['AB', '12345678901', ' 1234', '1234-', 'AB#12']) {
      expect(CP_EXTRANJERO.test(cp)).toBe(false);
    }
  });

  it('bienes inmuebles: 3 y 10 caracteres valen; 2 y 11 no', async () => {
    expect(await mensajes(BienInmuebleDto, 'codigoPostalExt', 'AB1')).toEqual(
      [],
    );
    expect(
      await mensajes(BienInmuebleDto, 'codigoPostalExt', '1234567890'),
    ).toEqual([]);
    expect(
      await mensajes(BienInmuebleDto, 'codigoPostalExt', 'AB'),
    ).not.toEqual([]);
    expect(
      await mensajes(BienInmuebleDto, 'codigoPostalExt', '12345678901'),
    ).not.toEqual([]);
  });
});

describe('extensión telefónica', () => {
  it('acepta de 1 a 6 dígitos', async () => {
    for (const campo of ['extension', 'otroExtension']) {
      expect(await mensajes(EmpleoDto, campo, '1')).toEqual([]);
      expect(await mensajes(EmpleoDto, campo, '123456')).toEqual([]);
      expect(await mensajes(EmpleoDto, campo, '1234567')).toEqual([
        'La extensión debe tener de 1 a 6 dígitos.',
      ]);
      expect(await mensajes(EmpleoDto, campo, '12a')).toHaveLength(1);
    }
  });
});

describe('año y número de serie del vehículo', () => {
  const minimo = 1900;
  const maximo = () => anioActual() + 1;

  it('el año va de 1900 al año actual + 1 (vehículos y préstamo o comodato)', async () => {
    const dtos: [new () => object, string][] = [
      [VehiculoDto, 'ano'],
      [PrestamoComodatoDto, 'vAno'],
    ];
    for (const [clase, campo] of dtos) {
      expect(await mensajes(clase, campo, minimo)).toEqual([]);
      expect(await mensajes(clase, campo, maximo())).toEqual([]);
      expect(await mensajes(clase, campo, String(maximo()))).toEqual([]);
      expect(await mensajes(clase, campo, minimo - 1)).toEqual([
        `El año debe estar entre ${minimo} y ${maximo()}.`,
      ]);
      expect(await mensajes(clase, campo, maximo() + 1)).toHaveLength(1);
      expect(await mensajes(clase, campo, 2020.5)).toHaveLength(1);
    }
  });

  it('el número de serie tiene hasta 17 letras o números', async () => {
    expect(NUM_SERIE_VEHICULO.test('1HGCM82633A004352')).toBe(true);
    for (const [clase, campo] of [
      [VehiculoDto, 'numSerie'],
      [PrestamoComodatoDto, 'vNumSerie'],
    ] as [new () => object, string][]) {
      expect(await mensajes(clase, campo, 'A')).toEqual([]);
      expect(await mensajes(clase, campo, '1hgcm82633a004352')).toEqual([]);
      expect(await mensajes(clase, campo, '1HGCM82633A0043521')).toEqual([
        'El número de serie tiene hasta 17 letras o números.',
      ]);
      expect(await mensajes(clase, campo, 'AB 123')).toHaveLength(1);
    }
  });
});

describe('toma de decisiones: puesto o rol', () => {
  it('es texto libre de hasta 255 caracteres', async () => {
    expect(
      await mensajes(TomaDecisionesDto, 'puestoRol', 'Consejero 2 (suplente)'),
    ).toEqual([]);
    expect(
      await mensajes(TomaDecisionesDto, 'puestoRol', 'A'.repeat(255)),
    ).toEqual([]);
    expect(
      await mensajes(TomaDecisionesDto, 'puestoRol', 'A'.repeat(256)),
    ).toHaveLength(1);
  });
});
