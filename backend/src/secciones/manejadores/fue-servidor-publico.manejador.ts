import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import { INSTRUMENTO_OTRO } from '../constantes-patrimonial';
import { FueServidorPublicoDto } from '../dto/fue-servidor-publico.dto';
import {
  TipoBienEnajenacion,
  TipoInstrumento,
} from '../modelos/catalogos-patrimonial.model';
import { FueServidorPublico } from '../modelos/fue-servidor-publico.model';
import { aNumero, exigirCatalogo } from './ayudas-patrimonial';
import { ManejadorTabla } from './manejador-tabla.base';

// Columnas que solo aplican cuando la respuesta es "Sí".
const COLUMNAS_DETALLE = [
  'fechaInicio',
  'fechaConclusion',
  'remuneracionNeta',
  'ingresoPorActividadIce',
  'nombreRazonSocial',
  'tipoDeNegocio',
  'ingresoPorActividadFinanciera',
  'tipoDeInstrumentoId',
  'especifiqueInstrumento',
  'ingresoPorServiciosProfesionales',
  'tipoDeServicio',
  'ingresoPorEnajenacionBienes',
  'tipoDeBienId',
  'ingresoOtrosNoConsiderados',
  'tipoDeIngresoNoConsiderado',
  'ingresoNetoPareja',
  'observaciones',
];

// ¿Te desempeñaste como servidor público el año inmediato anterior?: única, FK declaracion_id.
@Injectable()
export class FueServidorPublicoManejador extends ManejadorTabla<FueServidorPublico> {
  readonly clave: SeccionClave = 'fue-servidor-publico';
  protected readonly clase = FueServidorPublicoDto;

  constructor(
    @InjectModel(FueServidorPublico, 'declaranet')
    protected readonly modelo: typeof FueServidorPublico,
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

  protected async columnas(dto: object) {
    const d = dto as FueServidorPublicoDto;
    await exigirCatalogo(
      this.instrumentoModel,
      d.tipoDeInstrumentoId,
      'El tipo de instrumento no es válido',
    );
    await exigirCatalogo(
      this.bienModel,
      d.tipoDeBienId,
      'El tipo de bien enajenado no es válido',
    );
    if (
      d.fechaInicio &&
      d.fechaConclusion &&
      d.fechaConclusion < d.fechaInicio
    ) {
      throw new BadRequestException(
        'La fecha de conclusión no puede ser anterior a la de inicio',
      );
    }
    return {
      fueServidorPublico: d.fueServidorPublico === 1,
      fechaInicio: d.fechaInicio ?? null,
      fechaConclusion: d.fechaConclusion ?? null,
      remuneracionNeta: d.remuneracionNeta ?? null,
      ingresoPorActividadIce: d.ingresoPorActividadIce ?? null,
      nombreRazonSocial: d.nombreRazonSocial ?? null,
      tipoDeNegocio: d.tipoDeNegocio ?? null,
      ingresoPorActividadFinanciera: d.ingresoPorActividadFinanciera ?? null,
      tipoDeInstrumentoId: d.tipoDeInstrumentoId ?? null,
      especifiqueInstrumento: d.especifiqueInstrumento ?? null,
      ingresoPorServiciosProfesionales:
        d.ingresoPorServiciosProfesionales ?? null,
      tipoDeServicio: d.tipoDeServicio ?? null,
      ingresoPorEnajenacionBienes: d.ingresoPorEnajenacionBienes ?? null,
      tipoDeBienId: d.tipoDeBienId ?? null,
      ingresoOtrosNoConsiderados: d.ingresoOtrosNoConsiderados ?? null,
      tipoDeIngresoNoConsiderado: d.tipoDeIngresoNoConsiderado ?? null,
      ingresoNetoPareja: d.ingresoNetoPareja ?? null,
      observaciones: d.observaciones ?? null,
    };
  }

  // Con "No" se borra todo el detalle (como el JS viejo). Con "Sí": limpia lo que no aplica
  // (un monto vacío o en 0 no lleva datos de apoyo), deja los montos con 2 decimales (columnas
  // DECIMAL(15,2) desde la migración 20261215160000) y recalcula los totales:
  //   otros = II.1 + II.2 + II.3 + II.4 + II.5
  //   neto  = remuneración + otros
  //   total = neto + ingreso de la pareja
  protected antesDeGuardar(valores: Record<string, unknown>) {
    const v = { ...valores };
    const nulos: Record<string, unknown> = {
      otrosIngresosTotal: null,
      ingresoNeto: null,
      totalIngresosDeclarantePareja: null,
    };
    if (v['fueServidorPublico'] !== true) {
      for (const c of COLUMNAS_DETALLE) v[c] = null;
      return { ...v, ...nulos };
    }
    const centavos = (n: number) => Math.round(n * 100) / 100;
    const monto = (c: string) => {
      const n = aNumero(v[c]);
      return n === null ? null : centavos(n);
    };
    const montos = [
      'remuneracionNeta',
      'ingresoPorActividadIce',
      'ingresoPorActividadFinanciera',
      'ingresoPorServiciosProfesionales',
      'ingresoPorEnajenacionBienes',
      'ingresoOtrosNoConsiderados',
      'ingresoNetoPareja',
    ];
    for (const c of montos) v[c] = monto(c);
    const vacio = (c: string) => !((v[c] as number | null) ?? 0);
    if (vacio('ingresoPorActividadIce')) {
      v['nombreRazonSocial'] = null;
      v['tipoDeNegocio'] = null;
    }
    if (vacio('ingresoPorActividadFinanciera')) {
      v['tipoDeInstrumentoId'] = null;
    }
    if (Number(v['tipoDeInstrumentoId']) !== INSTRUMENTO_OTRO) {
      v['especifiqueInstrumento'] = null;
    }
    if (vacio('ingresoPorServiciosProfesionales')) v['tipoDeServicio'] = null;
    if (vacio('ingresoPorEnajenacionBienes')) v['tipoDeBienId'] = null;
    if (vacio('ingresoOtrosNoConsiderados')) {
      v['tipoDeIngresoNoConsiderado'] = null;
    }
    // La columna del tipo de bien es texto en el sistema viejo.
    const tipoBien = v['tipoDeBienId'] as string | number | null;
    if (tipoBien !== null) v['tipoDeBienId'] = String(tipoBien);

    const n = (c: string) => aNumero(v[c]) ?? 0;
    const otros =
      n('ingresoPorActividadIce') +
      n('ingresoPorActividadFinanciera') +
      n('ingresoPorServiciosProfesionales') +
      n('ingresoPorEnajenacionBienes') +
      n('ingresoOtrosNoConsiderados');
    const neto = n('remuneracionNeta') + otros;
    return {
      ...v,
      otrosIngresosTotal: centavos(otros),
      ingresoNeto: centavos(neto),
      totalIngresosDeclarantePareja: centavos(neto + n('ingresoNetoPareja')),
    };
  }

  protected registro(f: FueServidorPublico) {
    return {
      fueServidorPublico: f.fueServidorPublico ? 1 : 0,
      fechaInicio: f.fechaInicio,
      fechaConclusion: f.fechaConclusion,
      remuneracionNeta: aNumero(f.remuneracionNeta),
      ingresoPorActividadIce: aNumero(f.ingresoPorActividadIce),
      nombreRazonSocial: f.nombreRazonSocial,
      tipoDeNegocio: f.tipoDeNegocio,
      ingresoPorActividadFinanciera: aNumero(f.ingresoPorActividadFinanciera),
      tipoDeInstrumentoId: f.tipoDeInstrumentoId,
      especifiqueInstrumento: f.especifiqueInstrumento,
      ingresoPorServiciosProfesionales: aNumero(
        f.ingresoPorServiciosProfesionales,
      ),
      tipoDeServicio: f.tipoDeServicio,
      ingresoPorEnajenacionBienes: aNumero(f.ingresoPorEnajenacionBienes),
      tipoDeBienId: aNumero(f.tipoDeBienId),
      ingresoOtrosNoConsiderados: aNumero(f.ingresoOtrosNoConsiderados),
      tipoDeIngresoNoConsiderado: f.tipoDeIngresoNoConsiderado,
      otrosIngresosTotal: aNumero(f.otrosIngresosTotal),
      ingresoNeto: aNumero(f.ingresoNeto),
      ingresoNetoPareja: aNumero(f.ingresoNetoPareja),
      totalIngresosDeclarantePareja: aNumero(f.totalIngresosDeclarantePareja),
      observaciones: f.observaciones,
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      tiposInstrumento: await listarCatalogo(this.instrumentoModel, 'valor'),
      tiposBienEnajenado: await listarCatalogo(this.bienModel, 'valor'),
    };
  }
}
