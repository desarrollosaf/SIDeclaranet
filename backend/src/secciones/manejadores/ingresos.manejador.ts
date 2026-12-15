import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { TIPO_MOVIMIENTO } from '../../declaracion/constantes';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import { INSTRUMENTO_OTRO } from '../constantes-patrimonial';
import { IngresosDto } from '../dto/ingresos.dto';
import { sumar } from '../dto/validadores-patrimonial';
import {
  TipoBienEnajenacion,
  TipoInstrumento,
} from '../modelos/catalogos-patrimonial.model';
import { IngresoNeto } from '../modelos/ingresos.model';
import { aNumero, exigirCatalogo } from './ayudas-patrimonial';
import { ManejadorTabla } from './manejador-tabla.base';

// Ingresos netos: única, FK declaracion_id. Los totales los calcula el servidor.
@Injectable()
export class IngresosManejador extends ManejadorTabla<IngresoNeto> {
  readonly clave: SeccionClave = 'ingresos';
  protected readonly clase = IngresosDto;

  constructor(
    @InjectModel(IngresoNeto, 'declaranet')
    protected readonly modelo: typeof IngresoNeto,
    @InjectModel(TipoInstrumento, 'declaranet')
    private readonly instrumentoModel: typeof TipoInstrumento,
    @InjectModel(TipoBienEnajenacion, 'declaranet')
    private readonly bienModel: typeof TipoBienEnajenacion,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object, declaracion: Declaracion) {
    const d = dto as IngresosDto;
    await exigirCatalogo(
      this.instrumentoModel,
      d.tipoDeInstrumento,
      'El tipo de instrumento no es válido',
    );
    await exigirCatalogo(
      this.bienModel,
      d.tipoBienEnajenadoId,
      'El tipo de bien enajenado no es válido',
    );
    // La enajenación no existe en la declaración inicial; en las demás pide el tipo de bien.
    if (
      declaracion.tipoMovimientoId !== TIPO_MOVIMIENTO.INICIAL &&
      (d.ingresoEnajenacion ?? 0) > 0 &&
      d.tipoBienEnajenadoId == null
    ) {
      throw new BadRequestException('El tipo de bien enajenado es obligatorio');
    }
    return {
      ingresoMensualPublico: d.ingresoMensualPublico,
      ingresoPorActividadIce: d.ingresoPorActividadIce ?? null,
      nombreRazonSocial: d.nombreRazonSocial ?? null,
      tipoDeNegocio: d.tipoDeNegocio ?? null,
      ingresoPorActividadFinanciera: d.ingresoPorActividadFinanciera ?? null,
      tipoDeInstrumento: d.tipoDeInstrumento ?? null,
      especifiqueInstrumento: d.especifiqueInstrumento ?? null,
      ingresoPorServiciosProfesionales:
        d.ingresoPorServiciosProfesionales ?? null,
      tipoDeServicio: d.tipoDeServicio ?? null,
      ingresoEnajenacion: d.ingresoEnajenacion ?? null,
      tipoBienEnajenadoId: d.tipoBienEnajenadoId ?? null,
      ingresoOtros: d.ingresoOtros ?? null,
      tipoDeIngreso: d.tipoDeIngreso ?? null,
      ingresoMensualNetoPareja: d.ingresoMensualNetoPareja ?? null,
      aclaracionesObservaciones: d.aclaracionesObservaciones ?? null,
    };
  }

  // Limpia lo que no aplica y recalcula los totales (nunca se confía en el cliente):
  //   suma  = II.1 + II.2 + II.3 + II.4 + II.5
  //   neto  = I + suma
  //   total = neto + ingreso de la pareja
  protected antesDeGuardar(
    valores: Record<string, unknown>,
    declaracion: Declaracion,
  ) {
    const v = { ...valores };
    const num = (c: string) => aNumero(v[c]);
    // Sin monto (vacío o 0) no hay datos de apoyo.
    const sinMonto = (c: string) => !(num(c) ?? 0);
    if (sinMonto('ingresoPorActividadIce')) {
      v['nombreRazonSocial'] = null;
      v['tipoDeNegocio'] = null;
    }
    if (sinMonto('ingresoPorActividadFinanciera')) {
      v['tipoDeInstrumento'] = null;
      v['especifiqueInstrumento'] = null;
    }
    if (Number(v['tipoDeInstrumento']) !== INSTRUMENTO_OTRO) {
      v['especifiqueInstrumento'] = null;
    }
    if (sinMonto('ingresoPorServiciosProfesionales')) {
      v['tipoDeServicio'] = null;
    }
    if (declaracion.tipoMovimientoId === TIPO_MOVIMIENTO.INICIAL) {
      v['ingresoEnajenacion'] = null;
    }
    if (sinMonto('ingresoEnajenacion')) {
      v['tipoBienEnajenadoId'] = null;
    }
    if (sinMonto('ingresoOtros')) {
      v['tipoDeIngreso'] = null;
    }
    const suma = sumar(
      num('ingresoPorActividadIce'),
      num('ingresoPorActividadFinanciera'),
      num('ingresoPorServiciosProfesionales'),
      num('ingresoEnajenacion'),
      num('ingresoOtros'),
    );
    const neto = sumar(num('ingresoMensualPublico'), suma);
    return {
      ...v,
      ingresoMensualSuma: suma,
      ingresoMensualNeto: neto,
      totalIngresosDeclarantePareja: sumar(
        neto,
        num('ingresoMensualNetoPareja'),
      ),
    };
  }

  protected registro(f: IngresoNeto) {
    return {
      ingresoMensualPublico: aNumero(f.ingresoMensualPublico),
      ingresoPorActividadIce: aNumero(f.ingresoPorActividadIce),
      nombreRazonSocial: f.nombreRazonSocial,
      tipoDeNegocio: f.tipoDeNegocio,
      ingresoPorActividadFinanciera: aNumero(f.ingresoPorActividadFinanciera),
      tipoDeInstrumento: f.tipoDeInstrumento,
      especifiqueInstrumento: f.especifiqueInstrumento,
      ingresoPorServiciosProfesionales: aNumero(
        f.ingresoPorServiciosProfesionales,
      ),
      tipoDeServicio: f.tipoDeServicio,
      ingresoEnajenacion: aNumero(f.ingresoEnajenacion),
      tipoBienEnajenadoId: f.tipoBienEnajenadoId,
      ingresoOtros: aNumero(f.ingresoOtros),
      tipoDeIngreso: f.tipoDeIngreso,
      ingresoMensualSuma: aNumero(f.ingresoMensualSuma),
      ingresoMensualNeto: aNumero(f.ingresoMensualNeto),
      ingresoMensualNetoPareja: aNumero(f.ingresoMensualNetoPareja),
      totalIngresosDeclarantePareja: aNumero(f.totalIngresosDeclarantePareja),
      aclaracionesObservaciones: f.aclaracionesObservaciones,
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      tiposInstrumento: await listarCatalogo(this.instrumentoModel, 'valor'),
      tiposBienEnajenado: await listarCatalogo(this.bienModel, 'valor'),
    };
  }
}
