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
  UBICACION_EXTRANJERO,
  UBICACION_MEXICO,
} from '../dto/bienes-comunes';
import { VEHICULO_OTRO, VehiculoDto } from '../dto/vehiculos.dto';
import {
  BienFormaAdquisicion,
  BienFormaPago,
  BienLugarRegistro,
  BienRegimenFiscal,
  BienRelacionTransmisor,
  BienTipoMoneda,
  BienTipoVehiculo,
  BienTitularBien,
} from '../modelos/catalogos-bienes.model';
import { Entidad, MotivoBaja, Pais } from '../modelos/catalogos.model';
import { Vehiculo } from '../modelos/vehiculo.model';
import { DOMICILIABLE_DECLARACION } from '../secciones.constantes';
import {
  exigirEnCatalogo,
  exigirFechaNoFutura,
  exigirSiHay,
  listarMonedas,
} from './bienes-comunes';
import { ManejadorTabla } from './manejador-tabla.base';

// Vehículos (views/Vehiculos): múltiple, tabla vehiculos ligada a la declaración con
// vehiculosable_id/type; su tipo de operación es la columna tipo_operaciones_id (plural).
@Injectable()
export class VehiculosManejador extends ManejadorTabla<Vehiculo> {
  readonly clave: SeccionClave = 'vehiculos';
  protected readonly clase = VehiculoDto;

  constructor(
    @InjectModel(Vehiculo, 'declaranet')
    protected readonly modelo: typeof Vehiculo,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(BienTipoVehiculo, 'declaranet')
    private readonly tipoVehiculoModel: typeof BienTipoVehiculo,
    @InjectModel(BienTitularBien, 'declaranet')
    private readonly titularModel: typeof BienTitularBien,
    @InjectModel(BienRegimenFiscal, 'declaranet')
    private readonly regimenModel: typeof BienRegimenFiscal,
    @InjectModel(BienRelacionTransmisor, 'declaranet')
    private readonly relacionModel: typeof BienRelacionTransmisor,
    @InjectModel(BienLugarRegistro, 'declaranet')
    private readonly lugarModel: typeof BienLugarRegistro,
    @InjectModel(Entidad, 'declaranet')
    private readonly entidadModel: typeof Entidad,
    @InjectModel(Pais, 'declaranet')
    private readonly paisModel: typeof Pais,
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
    return {
      vehiculosableId: declaracion.id,
      vehiculosableType: DOMICILIABLE_DECLARACION,
    };
  }

  protected async columnas(dto: object) {
    const d = dto as VehiculoDto;
    await exigirEnCatalogo(
      this.tipoVehiculoModel,
      d.tipoVehiculoId,
      'El tipo de vehículo no es válido',
    );
    await exigirEnCatalogo(
      this.titularModel,
      d.titularId,
      'El titular del vehículo no es válido',
    );
    await exigirSiHay(
      this.regimenModel,
      d.tipoPersonaTerceroId,
      'El tipo de tercero no es válido',
    );
    await exigirEnCatalogo(
      this.regimenModel,
      d.tipoTransmisorId,
      'El tipo de transmisor no es válido',
    );
    await exigirEnCatalogo(
      this.relacionModel,
      d.relacionId,
      'La relación del transmisor no es válida',
    );
    await exigirEnCatalogo(
      this.lugarModel,
      d.lugarRegistroId,
      'El lugar de registro no es válido',
    );
    await exigirSiHay(
      this.entidadModel,
      d.entidadId,
      'La entidad federativa no es válida',
    );
    await exigirSiHay(this.paisModel, d.paisId, 'El país no es válido');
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
      d.monedaId,
      'El tipo de moneda no es válido',
    );
    exigirFechaNoFutura(
      d.fecha,
      'La fecha de adquisición no puede ser posterior a hoy',
    );
    return {
      tipoVehiculoId: d.tipoVehiculoId,
      otroVehiculo: d.otroVehiculo ?? null,
      titularId: d.titularId,
      tipoPersonaTercero: d.tipoPersonaTerceroId ?? null,
      bieniTerceroNombreF: d.nombreTerceroF ?? null,
      bieniTerceroNombreM: d.nombreTerceroM ?? null,
      bieniTerceroRfcF: d.rfcTerceroF ?? null,
      bieniTerceroRfcM: d.rfcTerceroM ?? null,
      tipoDePersona: d.tipoTransmisorId,
      vNombreFisica: d.nombreTransmisorF ?? null,
      vNombreMoral: d.nombreTransmisorM ?? null,
      vRfcFisica: d.rfcTransmisorF ?? null,
      vRfcMoral: d.rfcTransmisorM ?? null,
      relacionId: d.relacionId,
      relacionIdOtro: d.relacionOtro ?? null,
      vMarca: d.marca,
      vModelo: d.modelo,
      vAno: d.ano,
      vNumSerie: d.numSerie,
      lugarRegistro: d.lugarRegistroId,
      entidadesId: d.entidadId ?? null,
      paisId: d.paisId ?? null,
      tipoAdquisicionId: d.formaAdquisicionId,
      pagoId: d.formaPagoId ?? null,
      vValor: d.valor ?? null,
      tipoMonedasId: d.monedaId ?? null,
      vFecha: d.fecha,
      vAclaraciones: d.aclaraciones ?? null,
    };
  }

  // Limpia lo que no aplica según otros campos (como el JS y el controlador viejos).
  protected antesDeGuardar(valores: Record<string, unknown>) {
    const v = { ...valores };
    if (Number(v.tipoVehiculoId) !== VEHICULO_OTRO) v.otroVehiculo = null;
    if (Number(v.titularId) !== TITULAR_TERCERO) {
      v.tipoPersonaTercero = null;
      v.bieniTerceroNombreF = null;
      v.bieniTerceroNombreM = null;
      v.bieniTerceroRfcF = null;
      v.bieniTerceroRfcM = null;
    } else if (Number(v.tipoPersonaTercero) === TIPO_PERSONA_FISICA) {
      v.bieniTerceroNombreM = null;
      v.bieniTerceroRfcM = null;
    } else if (Number(v.tipoPersonaTercero) === TIPO_PERSONA_MORAL) {
      v.bieniTerceroNombreF = null;
      v.bieniTerceroRfcF = null;
    }
    if (Number(v.tipoDePersona) === TIPO_PERSONA_MORAL) {
      v.vNombreFisica = null;
      v.vRfcFisica = null;
    } else {
      v.vNombreMoral = null;
      v.vRfcMoral = null;
    }
    if (Number(v.relacionId) !== RELACION_OTRO) v.relacionIdOtro = null;
    if (Number(v.lugarRegistro) === UBICACION_MEXICO) v.paisId = null;
    else if (Number(v.lugarRegistro) === UBICACION_EXTRANJERO) {
      v.entidadesId = null;
    } else {
      v.entidadesId = null;
      v.paisId = null;
    }
    if (ADQUISICION_SIN_PAGO.includes(Number(v.tipoAdquisicionId))) {
      v.pagoId = null;
      v.vValor = null;
      v.tipoMonedasId = null;
    }
    return v;
  }

  protected registro(f: Vehiculo) {
    return {
      tipoVehiculoId: f.tipoVehiculoId,
      otroVehiculo: f.otroVehiculo,
      titularId: f.titularId,
      tipoPersonaTerceroId: f.tipoPersonaTercero,
      nombreTerceroF: f.bieniTerceroNombreF,
      rfcTerceroF: f.bieniTerceroRfcF,
      nombreTerceroM: f.bieniTerceroNombreM,
      rfcTerceroM: f.bieniTerceroRfcM,
      tipoTransmisorId: f.tipoDePersona,
      nombreTransmisorF: f.vNombreFisica,
      rfcTransmisorF: f.vRfcFisica,
      nombreTransmisorM: f.vNombreMoral,
      rfcTransmisorM: f.vRfcMoral,
      relacionId: f.relacionId,
      relacionOtro: f.relacionIdOtro,
      marca: f.vMarca,
      modelo: f.vModelo,
      ano: f.vAno,
      numSerie: f.vNumSerie,
      lugarRegistroId: f.lugarRegistro,
      entidadId: f.entidadesId,
      paisId: f.paisId,
      formaAdquisicionId: f.tipoAdquisicionId,
      formaPagoId: f.pagoId,
      valor: f.vValor,
      monedaId: f.tipoMonedasId,
      fecha: f.vFecha,
      aclaraciones: f.vAclaraciones,
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      tiposVehiculo: await listarCatalogo(this.tipoVehiculoModel, 'valor'),
      titulares: await listarCatalogo(this.titularModel, 'valor'),
      tiposPersona: await listarCatalogo(this.regimenModel, 'valor'),
      relacionesTransmisor: await listarCatalogo(this.relacionModel, 'valor'),
      lugaresRegistro: await listarCatalogo(this.lugarModel, 'valor'),
      entidades: await listarCatalogo(this.entidadModel, 'entidad'),
      paises: await listarCatalogo(this.paisModel, 'valor'),
      formasAdquisicion: await listarCatalogo(this.adquisicionModel, 'valor'),
      formasPago: await listarCatalogo(this.pagoModel, 'valor'),
      monedas: await listarMonedas(this.monedaModel),
    };
  }
}
