import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WhereOptions } from 'sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { TIPO_OPERACION } from '../../declaracion/constantes';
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
import {
  BienInmuebleDto,
  INMUEBLE_OTRO,
  INMUEBLE_TERRENO,
} from '../dto/bienes-inmuebles.dto';
import { BienInmueble } from '../modelos/bien-inmueble.model';
import {
  BienFormaAdquisicion,
  BienFormaPago,
  BienLugarUbicacion,
  BienRegimenFiscal,
  BienRelacionTransmisor,
  BienTipoInmueble,
  BienTipoMoneda,
  BienTitularBien,
  BienUnidadMedida,
  BienValorConformeA,
} from '../modelos/catalogos-bienes.model';
import { Entidad, MotivoBaja, Municipio } from '../modelos/catalogos.model';
import { Domicilio } from '../modelos/domicilio.model';
import {
  DOMICILIABLE_DECLARACION,
  MENSAJE_REGISTRO_NO_ENCONTRADO,
} from '../secciones.constantes';
import { validarDto } from '../validar-dto';
import {
  enTransaccion,
  exigirEnCatalogo,
  exigirFechaNoFutura,
  exigirSiHay,
  listarMonedas,
  porTipoPersona,
} from './bienes-comunes';
import { DatosSeccion } from './manejador-seccion';
import { ManejadorTabla } from './manejador-tabla.base';

/** Valor de domicilios.domiciliable_type de un bien inmueble. */
export const DOMICILIABLE_INMUEBLE = 'App\\BienInmueble';

type Columnas = Record<string, unknown>;

// Bienes inmuebles (views/BienesInmuebles): múltiple, tabla bienes_inmuebles ligada a la declaración
// con inmuebleable_id/type. Su domicilio (México o extranjero) vive en la tabla polimórfica
// domicilios, así que el alta, la edición, la baja y la lectura lo atienden junto con el inmueble.
@Injectable()
export class BienesInmueblesManejador extends ManejadorTabla<BienInmueble> {
  readonly clave: SeccionClave = 'bienes-inmuebles';
  protected readonly clase = BienInmuebleDto;

  constructor(
    @InjectModel(BienInmueble, 'declaranet')
    protected readonly modelo: typeof BienInmueble,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(Domicilio, 'declaranet')
    private readonly domicilioModel: typeof Domicilio,
    @InjectModel(BienTipoInmueble, 'declaranet')
    private readonly tipoInmuebleModel: typeof BienTipoInmueble,
    @InjectModel(BienTitularBien, 'declaranet')
    private readonly titularModel: typeof BienTitularBien,
    @InjectModel(BienRegimenFiscal, 'declaranet')
    private readonly regimenModel: typeof BienRegimenFiscal,
    @InjectModel(BienUnidadMedida, 'declaranet')
    private readonly unidadModel: typeof BienUnidadMedida,
    @InjectModel(BienFormaAdquisicion, 'declaranet')
    private readonly adquisicionModel: typeof BienFormaAdquisicion,
    @InjectModel(BienFormaPago, 'declaranet')
    private readonly pagoModel: typeof BienFormaPago,
    @InjectModel(BienRelacionTransmisor, 'declaranet')
    private readonly relacionModel: typeof BienRelacionTransmisor,
    @InjectModel(BienValorConformeA, 'declaranet')
    private readonly valorConformeModel: typeof BienValorConformeA,
    @InjectModel(BienTipoMoneda, 'declaranet')
    private readonly monedaModel: typeof BienTipoMoneda,
    @InjectModel(BienLugarUbicacion, 'declaranet')
    private readonly ubicacionModel: typeof BienLugarUbicacion,
    @InjectModel(Entidad, 'declaranet')
    private readonly entidadModel: typeof Entidad,
    @InjectModel(Municipio, 'declaranet')
    private readonly municipioModel: typeof Municipio,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return {
      inmuebleableId: declaracion.id,
      inmuebleableType: DOMICILIABLE_DECLARACION,
    };
  }

  protected async columnas(dto: object) {
    const d = dto as BienInmuebleDto;
    await exigirEnCatalogo(
      this.tipoInmuebleModel,
      d.tipoInmuebleId,
      'El tipo de inmueble no es válido',
    );
    await exigirEnCatalogo(
      this.titularModel,
      d.titularId,
      'El titular del inmueble no es válido',
    );
    await exigirSiHay(
      this.regimenModel,
      d.tipoTerceroId,
      'El tipo de tercero no es válido',
    );
    await exigirEnCatalogo(
      this.unidadModel,
      d.unidadMedidaTerrenoId,
      'La unidad de medida del terreno no es válida',
    );
    await exigirSiHay(
      this.unidadModel,
      d.unidadMedidaConstruccionId,
      'La unidad de medida de la construcción no es válida',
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
    await exigirEnCatalogo(
      this.regimenModel,
      d.tipoTransmisorId,
      'El tipo de transmisor no es válido',
    );
    await exigirEnCatalogo(
      this.relacionModel,
      d.relacionTransmisorId,
      'La relación del transmisor no es válida',
    );
    await exigirEnCatalogo(
      this.valorConformeModel,
      d.valorConformeId,
      'El valor conforme a no es válido',
    );
    await exigirSiHay(
      this.monedaModel,
      d.tipoMonedaId,
      'El tipo de moneda no es válido',
    );
    await exigirEnCatalogo(
      this.ubicacionModel,
      d.ubicacionInmuebleId,
      'La ubicación del inmueble no es válida',
    );
    exigirFechaNoFutura(
      d.fechaAdquisicion,
      'La fecha de adquisición no puede ser posterior a hoy',
    );
    return {
      tipoInmuebleId: d.tipoInmuebleId,
      tipoInmueble: d.tipoInmueble ?? null,
      titularId: d.titularId,
      tipoTerceroId: d.tipoTerceroId ?? null,
      nombreRazonTercero: porTipoPersona(
        d.tipoTerceroId,
        d.nombreRazonTerceroFisica,
        d.nombreRazonTerceroMoral,
      ),
      rfcTercero: porTipoPersona(
        d.tipoTerceroId,
        d.rfcTerceroFisica,
        d.rfcTerceroMoral,
      ),
      porcentajePropiedad: d.porcentajePropiedad,
      superficieTerreno: d.superficieTerreno,
      unidadMedidaTerrenoId: d.unidadMedidaTerrenoId,
      superficieConstruccion: d.superficieConstruccion ?? null,
      unidadMedidaConstruccionId: d.unidadMedidaConstruccionId ?? null,
      formaAdquisicionId: d.formaAdquisicionId,
      formaPagoId: d.formaPagoId ?? null,
      tipoTransmisorId: d.tipoTransmisorId,
      nombreRazonTransmisor: porTipoPersona(
        d.tipoTransmisorId,
        d.nombreTransmisorF,
        d.nombreTransmisorM,
      ),
      rfcTransmisor: porTipoPersona(
        d.tipoTransmisorId,
        d.rfcTransmisorF,
        d.rfcTransmisorM,
      ),
      relacionTransmisorId: d.relacionTransmisorId,
      relacionTransmisor: d.relacionTransmisor ?? null,
      valorAdquisicion: d.valorAdquisicion ?? null,
      valorConformeId: d.valorConformeId,
      tipoMonedaId: d.tipoMonedaId ?? null,
      fechaAdquisicion: d.fechaAdquisicion,
      datosRegistro: d.datosRegistro,
      ubicacionInmuebleId: d.ubicacionInmuebleId,
      observaciones: d.observaciones ?? null,
    };
  }

  // Columnas del domicilio (México o extranjero) según la ubicación; el resto va vacío.
  private async columnasDomicilio(d: BienInmuebleDto): Promise<Columnas> {
    const vacio: Columnas = {
      calle: null,
      numExt: null,
      numInt: null,
      colonia: null,
      codigoPostal: null,
      entidadId: null,
      municipioId: null,
      pais: null,
      entidad: null,
    };
    if (Number(d.ubicacionInmuebleId) === UBICACION_MEXICO) {
      await exigirEnCatalogo(
        this.entidadModel,
        d.entidadId,
        'La entidad federativa no es válida',
      );
      // El municipio debe pertenecer a la entidad elegida.
      await exigirEnCatalogo(
        this.municipioModel,
        d.municipioId,
        'El municipio o alcaldía no pertenece a la entidad federativa',
        { entidadId: d.entidadId },
      );
      return {
        ...vacio,
        calle: d.calle,
        numExt: d.numExt,
        numInt: d.numInt ?? null,
        colonia: d.colonia,
        codigoPostal: d.codigoPostal,
        entidadId: d.entidadId,
        municipioId: d.municipioId,
      };
    }
    if (Number(d.ubicacionInmuebleId) === UBICACION_EXTRANJERO) {
      return {
        ...vacio,
        calle: d.calleExt,
        numExt: d.numExtExt,
        numInt: d.numIntExt ?? null,
        colonia: d.coloniaExt,
        codigoPostal: d.codigoPostalExt,
        pais: d.paisExt,
        entidad: d.entidadExt,
      };
    }
    return vacio;
  }

  // Limpia lo que no aplica según otros campos (como el JS y el controlador viejos).
  protected antesDeGuardar(valores: Columnas) {
    const v = { ...valores };
    if (Number(v.tipoInmuebleId) !== INMUEBLE_OTRO) v.tipoInmueble = null;
    if (Number(v.tipoInmuebleId) === INMUEBLE_TERRENO) {
      v.superficieConstruccion = null;
      v.unidadMedidaConstruccionId = null;
    }
    if (Number(v.titularId) !== TITULAR_TERCERO) {
      v.tipoTerceroId = null;
      v.nombreRazonTercero = null;
      v.rfcTercero = null;
    }
    if (Number(v.relacionTransmisorId) !== RELACION_OTRO) {
      v.relacionTransmisor = null;
    }
    if (ADQUISICION_SIN_PAGO.includes(Number(v.formaAdquisicionId))) {
      v.formaPagoId = null;
      v.valorAdquisicion = null;
      v.tipoMonedaId = null;
    }
    return v;
  }

  // ----- Escritura: inmueble y domicilio juntos -----------------------------------------

  async crear(declaracion: Declaracion, body: unknown): Promise<void> {
    const dto = await validarDto(this.clase, body);
    const domicilio = await this.columnasDomicilio(dto);
    const valores = await this.antesDeGuardar(await this.columnas(dto));
    await enTransaccion(this.modelo, async (transaction) => {
      const inmueble = (await this.modelo.create(
        {
          ...valores,
          ...this.filtro(declaracion),
          tipoOperacionId: TIPO_OPERACION.AGREGAR,
        } as never,
        { transaction } as never,
      )) as BienInmueble;
      await this.domicilioModel.create(
        {
          ...domicilio,
          domiciliableId: inmueble.id,
          domiciliableType: DOMICILIABLE_INMUEBLE,
          tipoOperacionId: TIPO_OPERACION.AGREGAR,
        } as never,
        { transaction } as never,
      );
    });
  }

  async actualizar(
    declaracion: Declaracion,
    registroId: number,
    body: unknown,
  ): Promise<void> {
    const fila = await this.modelo.findOne({
      where: { ...this.vigentes(declaracion), id: registroId } as WhereOptions,
    });
    if (!fila) throw new NotFoundException(MENSAJE_REGISTRO_NO_ENCONTRADO);
    const dto = await validarDto(this.clase, body);
    const domicilio = await this.columnasDomicilio(dto);
    const valores = await this.antesDeGuardar(await this.columnas(dto));
    await enTransaccion(this.modelo, async (transaction) => {
      await fila.update(
        {
          ...valores,
          tipoOperacionId: fila.enviado
            ? TIPO_OPERACION.MODIFICAR
            : fila.tipoOperacionId,
        } as never,
        { transaction } as never,
      );
      const actual = await this.domicilioModel.findOne({
        where: this.filtroDomicilio(fila.id),
        transaction,
      } as never);
      if (actual) {
        await actual.update(
          {
            ...domicilio,
            tipoOperacionId: actual.enviado
              ? TIPO_OPERACION.MODIFICAR
              : actual.tipoOperacionId,
          } as never,
          { transaction } as never,
        );
      } else {
        await this.domicilioModel.create(
          {
            ...domicilio,
            ...this.filtroDomicilio(fila.id),
            tipoOperacionId: TIPO_OPERACION.AGREGAR,
          } as never,
          { transaction } as never,
        );
      }
    });
  }

  /** Un inmueble no enviado se borra junto con su domicilio; uno enviado pasa a BAJA con motivo. */
  async baja(
    declaracion: Declaracion,
    registroId: number,
    body?: unknown,
  ): Promise<void> {
    const fila = await this.modelo.findOne({
      where: { ...this.vigentes(declaracion), id: registroId } as WhereOptions,
    });
    await super.baja(declaracion, registroId, body);
    if (fila && !fila.enviado) {
      await this.domicilioModel.destroy({
        where: this.filtroDomicilio(fila.id) as WhereOptions,
      });
    }
  }

  private filtroDomicilio(inmuebleId: number) {
    return {
      domiciliableId: inmuebleId,
      domiciliableType: DOMICILIABLE_INMUEBLE,
    };
  }

  // ----- Lectura -------------------------------------------------------------------------

  protected registro(f: BienInmueble) {
    return {
      tipoInmuebleId: f.tipoInmuebleId,
      tipoInmueble: f.tipoInmueble,
      titularId: f.titularId,
      tipoTerceroId: f.tipoTerceroId,
      nombreRazonTerceroFisica:
        Number(f.tipoTerceroId) === TIPO_PERSONA_FISICA
          ? f.nombreRazonTercero
          : null,
      rfcTerceroFisica:
        Number(f.tipoTerceroId) === TIPO_PERSONA_FISICA ? f.rfcTercero : null,
      nombreRazonTerceroMoral:
        Number(f.tipoTerceroId) === TIPO_PERSONA_MORAL
          ? f.nombreRazonTercero
          : null,
      rfcTerceroMoral:
        Number(f.tipoTerceroId) === TIPO_PERSONA_MORAL ? f.rfcTercero : null,
      porcentajePropiedad: f.porcentajePropiedad,
      superficieTerreno: f.superficieTerreno,
      unidadMedidaTerrenoId: f.unidadMedidaTerrenoId,
      superficieConstruccion: f.superficieConstruccion,
      unidadMedidaConstruccionId: f.unidadMedidaConstruccionId,
      formaAdquisicionId: f.formaAdquisicionId,
      formaPagoId: f.formaPagoId,
      tipoTransmisorId: f.tipoTransmisorId,
      nombreTransmisorF:
        Number(f.tipoTransmisorId) === TIPO_PERSONA_FISICA
          ? f.nombreRazonTransmisor
          : null,
      rfcTransmisorF:
        Number(f.tipoTransmisorId) === TIPO_PERSONA_FISICA
          ? f.rfcTransmisor
          : null,
      nombreTransmisorM:
        Number(f.tipoTransmisorId) === TIPO_PERSONA_MORAL
          ? f.nombreRazonTransmisor
          : null,
      rfcTransmisorM:
        Number(f.tipoTransmisorId) === TIPO_PERSONA_MORAL
          ? f.rfcTransmisor
          : null,
      relacionTransmisorId: f.relacionTransmisorId,
      relacionTransmisor: f.relacionTransmisor,
      valorAdquisicion: f.valorAdquisicion,
      valorConformeId: f.valorConformeId,
      tipoMonedaId: f.tipoMonedaId,
      fechaAdquisicion: f.fechaAdquisicion,
      datosRegistro: f.datosRegistro,
      ubicacionInmuebleId: f.ubicacionInmuebleId,
      observaciones: f.observaciones,
    };
  }

  // Agrega a cada registro los campos de su domicilio (México o extranjero).
  async obtener(declaracion: Declaracion): Promise<DatosSeccion> {
    const datos = await super.obtener(declaracion);
    const ids = datos.registros.map((r) => Number(r.id));
    if (ids.length === 0) return datos;
    const domicilios = await this.domicilioModel.findAll({
      where: {
        domiciliableType: DOMICILIABLE_INMUEBLE,
        domiciliableId: ids,
      } as WhereOptions,
    });
    const porInmueble = new Map(
      domicilios.map((dom) => [Number(dom.domiciliableId), dom]),
    );
    datos.registros = datos.registros.map((r) => ({
      ...r,
      ...this.camposDomicilio(
        porInmueble.get(Number(r.id)),
        Number(r.ubicacionInmuebleId),
      ),
    }));
    return datos;
  }

  private camposDomicilio(dom: Domicilio | undefined, ubicacion: number) {
    const mx = ubicacion === UBICACION_MEXICO;
    const ex = ubicacion === UBICACION_EXTRANJERO;
    return {
      calle: mx ? (dom?.calle ?? null) : null,
      numExt: mx ? (dom?.numExt ?? null) : null,
      numInt: mx ? (dom?.numInt ?? null) : null,
      entidadId: mx ? (dom?.entidadId ?? null) : null,
      municipioId: mx ? (dom?.municipioId ?? null) : null,
      colonia: mx ? (dom?.colonia ?? null) : null,
      codigoPostal: mx ? (dom?.codigoPostal ?? null) : null,
      calleExt: ex ? (dom?.calle ?? null) : null,
      numExtExt: ex ? (dom?.numExt ?? null) : null,
      numIntExt: ex ? (dom?.numInt ?? null) : null,
      paisExt: ex ? (dom?.pais ?? null) : null,
      entidadExt: ex ? (dom?.entidad ?? null) : null,
      coloniaExt: ex ? (dom?.colonia ?? null) : null,
      codigoPostalExt: ex ? (dom?.codigoPostal ?? null) : null,
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      tiposInmueble: await listarCatalogo(this.tipoInmuebleModel, 'valor'),
      titulares: await listarCatalogo(this.titularModel, 'valor'),
      tiposPersona: await listarCatalogo(this.regimenModel, 'valor'),
      unidadesMedida: await listarCatalogo(this.unidadModel, 'clave'),
      formasAdquisicion: await listarCatalogo(this.adquisicionModel, 'valor'),
      formasPago: await listarCatalogo(this.pagoModel, 'valor'),
      relacionesTransmisor: await listarCatalogo(this.relacionModel, 'valor'),
      valoresConforme: await listarCatalogo(this.valorConformeModel, 'valor'),
      monedas: await listarMonedas(this.monedaModel),
      ubicaciones: await listarCatalogo(this.ubicacionModel, 'valor'),
      entidades: await listarCatalogo(this.entidadModel, 'entidad'),
    };
  }
}
