import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  registerDecorator,
  ValidationOptions,
} from 'class-validator';
import { TextoMayusculas } from './transformaciones';
import { FechaIso, IdCatalogo, Opcional, RequeridoSi } from './validadores';

// Piezas compartidas por los DTO de pareja, dependientes, adeudos y préstamo o comodato.

const vacio = (v: unknown) => v === null || v === undefined || v === '';

// Patrones de los formularios viejos (en mayúsculas: el texto ya llega en mayúsculas).
export const PATRON_NOMBRE_PERSONA = /^[A-ZÀ-ÖØ-ÞĀ-ž ,.'-]{2,48}$/;
export const PATRON_CURP =
  /^[A-Z]{4}\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[HM](AS|BC|BS|CC|CL|CM|CS|CH|DF|DG|GT|GR|HG|JC|MC|MN|MS|NT|NL|OC|PL|QT|QR|SP|SL|SR|TC|TS|TL|VZ|YN|ZS|NE)[A-Z]{3}[0-9A-Z]\d$/;
// RFC de persona física con homoclave opcional (10 a 13) y de persona moral (12).
export const PATRON_RFC_FISICA = /^[A-Z&Ñ]{4}\d{6}[A-Z0-9]{0,3}$/;
export const PATRON_RFC_FISICA_13 = /^[A-Z&Ñ]{4}\d{6}[A-Z0-9]{3}$/;
export const PATRON_RFC_MORAL = /^[A-Z&Ñ]{3}\d{6}[A-Z0-9]{3}$/;
export const PATRON_NUM_DOMICILIO = /^[A-Z0-9-]{1,8}$/;
export const PATRON_CP_NACIONAL = /^\d{5}$/;
export const PATRON_CP_EXTRANJERO = /^[A-Z0-9]{5}$/;

/** AAAA-MM-DD de hoy en la hora de México (para rechazar fechas futuras). */
export function hoyIso(): string {
  return new Date().toLocaleDateString('sv-SE', {
    timeZone: 'America/Mexico_City',
  });
}

/** Fecha ISO real y no posterior a hoy. */
export function FechaPasada(mensaje: string, opciones?: ValidationOptions) {
  return (objeto: object, propiedad: string) => {
    FechaIso(mensaje, opciones)(objeto, propiedad);
    registerDecorator({
      name: 'fechaNoFutura',
      target: objeto.constructor,
      propertyName: propiedad,
      options: {
        message: 'La fecha no puede ser posterior a hoy',
        ...opciones,
      },
      validator: {
        validate: (valor: unknown) =>
          typeof valor === 'string' && valor <= hoyIso(),
      },
    });
  };
}

/** Entero >= 0 (las columnas de monto del sistema viejo son enteras: "sin centavos"). */
export const EnteroMonto = (
  mensaje = 'El monto no es válido',
  maximo = 999_999_999,
) =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) => {
      if (vacio(value)) return null;
      if (typeof value === 'string') {
        const limpio = value.replace(/[,\s]/g, '');
        return limpio === '' ? null : Number(limpio);
      }
      return value;
    }),
    IsInt({ message: mensaje }),
    Min(0, { message: 'El monto no puede ser negativo' }),
    Max(maximo, { message: 'El monto es demasiado grande' }),
  );

/** Texto libre en mayúsculas con longitud máxima. */
export const TextoCorto = (max = 255) =>
  applyDecorators(
    TextoMayusculas(),
    IsString({ message: 'El texto no es válido' }),
    MaxLength(max, { message: `El texto no debe exceder ${max} caracteres` }),
  );

/**
 * Domicilio de una persona (pareja, dependiente, inmueble prestado): nacional o extranjero.
 * Cada DTO dice cuál aplica en `tipoDomicilio()` (1 = México, 2 = extranjero, otro = ninguno).
 * Los campos del que no aplica se ignoran y se guardan vacíos.
 */
export class DomicilioPersonaDto {
  /** 1 = México, 2 = extranjero, null = sin domicilio. */
  tipoDomicilio(): number | null {
    return null;
  }

  // ----- México -----
  @RequeridoSi(
    (o: DomicilioPersonaDto) => o.tipoDomicilio() === 1,
    'La calle es obligatoria',
  )
  @TextoCorto(255)
  calle?: string | null;

  @RequeridoSi(
    (o: DomicilioPersonaDto) => o.tipoDomicilio() === 1,
    'El número exterior es obligatorio',
  )
  @TextoMayusculas()
  @Matches(PATRON_NUM_DOMICILIO, {
    message:
      'El número exterior no es válido (máx. 8 letras, números o guiones)',
  })
  numExt?: string | null;

  @Opcional()
  @TextoMayusculas()
  @Matches(/^[A-Z0-9-]{1,8}$/, {
    message:
      'El número interior no es válido (máx. 8 letras, números o guiones)',
  })
  numInt?: string | null;

  @RequeridoSi(
    (o: DomicilioPersonaDto) => o.tipoDomicilio() === 1,
    'La entidad federativa es obligatoria',
  )
  @IdCatalogo('La entidad federativa no es válida')
  entidadId?: number | null;

  @RequeridoSi(
    (o: DomicilioPersonaDto) => o.tipoDomicilio() === 1,
    'El municipio o alcaldía es obligatorio',
  )
  @IdCatalogo('El municipio o alcaldía no es válido')
  municipioId?: number | null;

  @RequeridoSi(
    (o: DomicilioPersonaDto) => o.tipoDomicilio() === 1,
    'La colonia o localidad es obligatoria',
  )
  @TextoCorto(255)
  colonia?: string | null;

  @RequeridoSi(
    (o: DomicilioPersonaDto) => o.tipoDomicilio() === 1,
    'El código postal es obligatorio',
  )
  @TextoMayusculas()
  @Matches(PATRON_CP_NACIONAL, {
    message: 'El código postal debe tener 5 dígitos',
  })
  codigoPostal?: string | null;

  // ----- Extranjero -----
  @RequeridoSi(
    (o: DomicilioPersonaDto) => o.tipoDomicilio() === 2,
    'La calle es obligatoria',
  )
  @TextoCorto(255)
  extCalle?: string | null;

  @RequeridoSi(
    (o: DomicilioPersonaDto) => o.tipoDomicilio() === 2,
    'El número exterior es obligatorio',
  )
  @TextoMayusculas()
  @Matches(PATRON_NUM_DOMICILIO, {
    message:
      'El número exterior no es válido (máx. 8 letras, números o guiones)',
  })
  extNumExt?: string | null;

  @Opcional()
  @TextoMayusculas()
  @Matches(/^[A-Z0-9-]{1,8}$/, {
    message:
      'El número interior no es válido (máx. 8 letras, números o guiones)',
  })
  extNumInt?: string | null;

  @RequeridoSi(
    (o: DomicilioPersonaDto) => o.tipoDomicilio() === 2,
    'El país es obligatorio',
  )
  @TextoCorto(255)
  extPais?: string | null;

  @RequeridoSi(
    (o: DomicilioPersonaDto) => o.tipoDomicilio() === 2,
    'El estado o provincia es obligatorio',
  )
  @TextoCorto(255)
  extEstado?: string | null;

  @RequeridoSi(
    (o: DomicilioPersonaDto) => o.tipoDomicilio() === 2,
    'La ciudad o localidad es obligatoria',
  )
  @TextoCorto(255)
  extCiudad?: string | null;

  @RequeridoSi(
    (o: DomicilioPersonaDto) => o.tipoDomicilio() === 2,
    'El código postal es obligatorio',
  )
  @TextoMayusculas()
  @Matches(PATRON_CP_EXTRANJERO, {
    message: 'El código postal debe tener 5 letras o números',
  })
  extCodigoPostal?: string | null;
}

// parentesco_relaciones.id "OTRO (ESPECIFIQUE)". Supuesto: el viejo usaba 20 de relacion_transmisores,
// pero la llave foránea de dependientes_economicos apunta a parentesco_relaciones (migración 2021_04_15).
export const PARENTESCO_OTRO = 23;
