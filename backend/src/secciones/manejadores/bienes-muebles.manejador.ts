import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import {
  ADQUISICION_SIN_PAGO,
  RELACION_OTRO,
  TIPO_PERSONA_FISICA,
  TIPO_PERSONA_MORAL,
  TITULAR_TERCERO,
} from '../dto/bienes-comunes';
import { BienMuebleDto, MUEBLE_OTRO } from '../dto/bienes-muebles.dto';
import { BienMueble } from '../modelos/bien-mueble.model';
import {
  BienFormaAdquisicion,
  BienFormaPago,
  BienRegimenFiscal,
  BienRelacionTransmisor,
  BienTipoBienMueble,
  BienTipoMoneda,
  BienTitularBien,
} from '../modelos/catalogos-bienes.model';
import { MotivoBaja } from '../modelos/catalogos.model';
import {
  exigirEnCatalogo,
  exigirFechaNoFutura,
  exigirSiHay,
  listarMonedas,
  porTipoPersona,
} from './bienes-comunes';
import { ManejadorTabla } from './manejador-tabla.base';

// Bienes muebles (views/BienesMuebles): múltiple, tabla bienes_muebles con FK directa declaracion_id.
@Injectable()
export class BienesMueblesManejador extends ManejadorTabla<BienMueble> {
  readonly clave: SeccionClave = 'bienes-muebles';
  protected readonly clase = BienMuebleDto;

  constructor(
    @InjectModel(BienMueble, 'declaranet')
    protected readonly modelo: typeof BienMueble,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(BienTitularBien, 'declaranet')
    private readonly titularModel: typeof BienTitularBien,
    @InjectModel(BienTipoBienMueble, 'declaranet')
    private readonly tipoBienModel: typeof BienTipoBienMueble,
    @InjectModel(BienRegimenFiscal, 'declaranet')
    private readonly regimenModel: typeof BienRegimenFiscal,
    @InjectModel(BienRelacionTransmisor, 'declaranet')
    private readonly relacionModel: typeof BienRelacionTransmisor,
    @InjectModel(BienFormaAdquisicion, 'declaranet')
    private readonly adquisicionModel: typeof BienFormaAdquisicion,
    @InjectModel(BienFormaPago, 'declaranet')
    private readonly pagoModel: typeof BienFormaPago,
    @InjectModel(BienTipoMoneda, 'declaranet')
    private readonly monedaModel: typeof BienTipoMoneda,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object) {
    const d = dto as BienMuebleDto;
    await exigirEnCatalogo(
      this.titularModel,
      d.titularBienId,
      'El titular del bien no es válido',
    );
    await exigirEnCatalogo(
      this.tipoBienModel,
      d.tipoBienId,
      'El tipo de bien no es válido',
    );
    await exigirSiHay(
      this.regimenModel,
      d.tipoTerceroId,
      'El tipo de tercero no es válido',
    );
    await exigirEnCatalogo(
      this.regimenModel,
      d.transmisorPropiedadId,
      'El transmisor de la propiedad no es válido',
    );
    await exigirEnCatalogo(
      this.relacionModel,
      d.relacionTransmisorId,
      'La relación del transmisor no es válida',
    );
    await exigirEnCatalogo(
      this.adquisicionModel,
      d.formaAdquisicionId,
      'La forma de adquisición no es válida',
    );
    await exigirSiHay(
      this.pagoModel,
      d.formaPagoId,
      'La forma de pago no es válida',
    );
    await exigirSiHay(
      this.monedaModel,
      d.tipoMonedaId,
      'El tipo de moneda no es válido',
    );
    exigirFechaNoFutura(
      d.fechaAdquisicion,
      'La fecha de adquisición no puede ser posterior a hoy',
    );
    return {
      titularBienId: d.titularBienId,
      tipoBienId: d.tipoBienId,
      especifique: d.especifique ?? null,
      tipoTerceroId: d.tipoTerceroId ?? null,
      nombreTercero: d.nombreTercero ?? null,
      denominacionRazon: d.denominacionRazon ?? null,
      rfcTercero: porTipoPersona(
        d.tipoTerceroId,
        d.rfcTerceroFisica,
        d.rfcTerceroMoral,
      ),
      transmisorPropiedadId: d.transmisorPropiedadId,
      nombreTransmisor: d.nombreTransmisor ?? null,
      denominacionRsTransmisor: d.denominacionRsTransmisor ?? null,
      rfcTransmisor: porTipoPersona(
        d.transmisorPropiedadId,
        d.rfcTransmisorF,
        d.rfcTransmisorM,
      ),
      relacionTransmisorId: d.relacionTransmisorId,
      especifiqueRelacionTransmisor: d.especifiqueRelacionTransmisor ?? null,
      descripcionBien: d.descripcionBien ?? null,
      formaAdquisicionId: d.formaAdquisicionId,
      formaPagoId: d.formaPagoId ?? null,
      valorAdquisicion: d.valorAdquisicion ?? null,
      tipoMonedaId: d.tipoMonedaId ?? null,
      fechaAdquisicion: d.fechaAdquisicion,
      aclaraciones: d.aclaraciones ?? null,
    };
  }

  // Limpia lo que no aplica según otros campos (como el JS y el controlador viejos).
  protected antesDeGuardar(valores: Record<string, unknown>) {
    const v = { ...valores };
    if (Number(v.titularBienId) !== TITULAR_TERCERO) {
      v.tipoTerceroId = null;
      v.nombreTercero = null;
      v.denominacionRazon = null;
      v.rfcTercero = null;
    } else if (Number(v.tipoTerceroId) === TIPO_PERSONA_FISICA) {
      v.denominacionRazon = null;
    } else if (Number(v.tipoTerceroId) === TIPO_PERSONA_MORAL) {
      v.nombreTercero = null;
    }
    if (Number(v.tipoBienId) !== MUEBLE_OTRO) v.especifique = null;
    if (Number(v.transmisorPropiedadId) === TIPO_PERSONA_MORAL) {
      v.nombreTransmisor = null;
    } else {
      v.denominacionRsTransmisor = null;
    }
    if (Number(v.relacionTransmisorId) !== RELACION_OTRO) {
      v.especifiqueRelacionTransmisor = null;
    }
    if (ADQUISICION_SIN_PAGO.includes(Number(v.formaAdquisicionId))) {
      v.formaPagoId = null;
      v.valorAdquisicion = null;
      v.tipoMonedaId = null;
    }
    return v;
  }

  protected registro(f: BienMueble) {
    return {
      titularBienId: f.titularBienId,
      tipoBienId: f.tipoBienId,
      especifique: f.especifique,
      tipoTerceroId: f.tipoTerceroId,
      nombreTercero: f.nombreTercero,
      denominacionRazon: f.denominacionRazon,
      rfcTerceroFisica:
        Number(f.tipoTerceroId) === TIPO_PERSONA_FISICA ? f.rfcTercero : null,
      rfcTerceroMoral:
        Number(f.tipoTerceroId) === TIPO_PERSONA_MORAL ? f.rfcTercero : null,
      transmisorPropiedadId: f.transmisorPropiedadId,
      nombreTransmisor: f.nombreTransmisor,
      denominacionRsTransmisor: f.denominacionRsTransmisor,
      rfcTransmisorF:
        Number(f.transmisorPropiedadId) !== TIPO_PERSONA_MORAL
          ? f.rfcTransmisor
          : null,
      rfcTransmisorM:
        Number(f.transmisorPropiedadId) === TIPO_PERSONA_MORAL
          ? f.rfcTransmisor
          : null,
      relacionTransmisorId: f.relacionTransmisorId,
      especifiqueRelacionTransmisor: f.especifiqueRelacionTransmisor,
      descripcionBien: f.descripcionBien,
      formaAdquisicionId: f.formaAdquisicionId,
      formaPagoId: f.formaPagoId,
      valorAdquisicion: f.valorAdquisicion,
      tipoMonedaId: f.tipoMonedaId,
      fechaAdquisicion: f.fechaAdquisicion,
      aclaraciones: f.aclaraciones,
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      titulares: await listarCatalogo(this.titularModel, 'valor'),
      tiposBien: await listarCatalogo(this.tipoBienModel, 'valor'),
      tiposPersona: await listarCatalogo(this.regimenModel, 'valor'),
      relacionesTransmisor: await listarCatalogo(this.relacionModel, 'valor'),
      formasAdquisicion: await listarCatalogo(this.adquisicionModel, 'valor'),
      formasPago: await listarCatalogo(this.pagoModel, 'valor'),
      monedas: await listarMonedas(this.monedaModel),
    };
  }
}
