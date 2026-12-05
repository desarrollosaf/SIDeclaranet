import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import { LUGAR_MEXICO, SECTOR_OTRO, SI } from '../dto/intereses-a.dto';
import {
  REGIMEN_FISICA,
  RepresentacionDto,
  TIPO_REPRESENTADO,
} from '../dto/representacion.dto';
import {
  Entidad,
  MotivoBaja,
  Pais,
  Respuesta,
} from '../modelos/catalogos.model';
import {
  LugarUbicacionIa,
  RegimenFiscalIa,
  SectorIa,
  TipoRelacionIa,
  TipoRepresentacionIa,
} from '../modelos/catalogos-intereses-a.model';
import { Representacion } from '../modelos/representacion.model';
import {
  exigirCatalogo,
  exigirCatalogoSiHay,
  exigirFechaNoFutura,
  siAplica,
} from './intereses-a.comun';
import { ManejadorTabla } from './manejador-tabla.base';

// Representación (múltiple), tabla representaciones.
@Injectable()
export class RepresentacionManejador extends ManejadorTabla<Representacion> {
  readonly clave: SeccionClave = 'representacion';
  protected readonly clase = RepresentacionDto;

  constructor(
    @InjectModel(Representacion, 'declaranet')
    protected readonly modelo: typeof Representacion,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(TipoRelacionIa, 'declaranet')
    private readonly titularModel: typeof TipoRelacionIa,
    @InjectModel(TipoRepresentacionIa, 'declaranet')
    private readonly tipoRepresentacionModel: typeof TipoRepresentacionIa,
    @InjectModel(RegimenFiscalIa, 'declaranet')
    private readonly regimenModel: typeof RegimenFiscalIa,
    @InjectModel(Respuesta, 'declaranet')
    private readonly respuestaModel: typeof Respuesta,
    @InjectModel(SectorIa, 'declaranet')
    private readonly sectorModel: typeof SectorIa,
    @InjectModel(LugarUbicacionIa, 'declaranet')
    private readonly lugarModel: typeof LugarUbicacionIa,
    @InjectModel(Entidad, 'declaranet')
    private readonly entidadModel: typeof Entidad,
    @InjectModel(Pais, 'declaranet')
    private readonly paisModel: typeof Pais,
  ) {
    super();
  }

  // La columna del tipo de operación de esta tabla es tipo_operaciones_id (mapeada en el modelo).
  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object) {
    const d = dto as RepresentacionDto;
    await exigirCatalogo(
      this.titularModel,
      d.titularId,
      'El titular de la representación no es válido',
    );
    await exigirCatalogo(
      this.tipoRepresentacionModel,
      d.tipoRepresentacionId,
      'El tipo de representación no es válido',
    );
    await exigirCatalogo(
      this.regimenModel,
      d.regimenRepresentanteId,
      'El tipo de representante / representado no es válido',
    );
    await exigirCatalogoSiHay(
      this.respuestaModel,
      d.respuestaId,
      'La respuesta sobre remuneración no es válida',
    );
    await exigirCatalogo(
      this.sectorModel,
      d.tipoSectorId,
      'El sector productivo no es válido',
    );
    await exigirCatalogo(
      this.lugarModel,
      d.lugarUbicaId,
      'El lugar donde se ubica no es válido',
    );
    await exigirCatalogoSiHay(
      this.entidadModel,
      d.entidadId,
      'La entidad federativa no es válida',
    );
    await exigirCatalogoSiHay(this.paisModel, d.paisId, 'El país no es válido');
    exigirFechaNoFutura(
      d.fechaRepresentacion,
      'La fecha es mayor a la fecha de registro, favor de comprobar',
    );
    // Una sola columna para nombre y RFC: según sea persona física o moral.
    const fisica = d.regimenRepresentanteId === REGIMEN_FISICA;
    return {
      titularId: d.titularId,
      tipoRepresentacionId: d.tipoRepresentacionId,
      fechaRepresentacion: d.fechaRepresentacion,
      regimenRepresentanteId: d.regimenRepresentanteId,
      nombreRepresentante:
        (fisica ? d.nombreRepresentanteFisica : d.nombreRepresentanteMoral) ??
        null,
      rfcRepresentante:
        (fisica ? d.rfcRepresentanteFisica : d.rfcRepresentanteMoral) ?? null,
      respuestaId: d.respuestaId ?? null,
      montoMensual: d.montoMensual ?? null,
      tipoSectorId: d.tipoSectorId,
      especifique: d.especifique ?? null,
      lugarUbicaId: d.lugarUbicaId,
      entidadId: d.entidadId ?? null,
      paisId: d.paisId ?? null,
      observaciones: d.observaciones ?? null,
    };
  }

  protected antesDeGuardar(v: Record<string, unknown>) {
    const mexico = v.lugarUbicaId === LUGAR_MEXICO;
    // Un representado no recibe remuneración (el viejo borraba la respuesta).
    const respuestaId =
      v.tipoRepresentacionId === TIPO_REPRESENTADO ? null : v.respuestaId;
    return {
      ...v,
      respuestaId,
      montoMensual: siAplica(respuestaId === SI, v.montoMensual),
      especifique: siAplica(v.tipoSectorId === SECTOR_OTRO, v.especifique),
      entidadId: siAplica(mexico, v.entidadId),
      paisId: siAplica(!mexico, v.paisId),
    };
  }

  protected registro(f: Representacion) {
    return {
      titularId: f.titularId,
      tipoRepresentacionId: f.tipoRepresentacionId,
      fechaRepresentacion: f.fechaRepresentacion,
      regimenRepresentanteId: f.regimenRepresentanteId,
      // El formulario viejo llenaba ambos juegos de campos con la misma columna.
      nombreRepresentanteFisica: f.nombreRepresentante,
      rfcRepresentanteFisica: f.rfcRepresentante,
      nombreRepresentanteMoral: f.nombreRepresentante,
      rfcRepresentanteMoral: f.rfcRepresentante,
      respuestaId: f.respuestaId,
      montoMensual: f.montoMensual,
      tipoSectorId: f.tipoSectorId,
      especifique: f.especifique,
      lugarUbicaId: f.lugarUbicaId,
      entidadId: f.entidadId,
      paisId: f.paisId,
      observaciones: f.observaciones,
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      titulares: await listarCatalogo(this.titularModel, 'valor'),
      tiposRepresentacion: await listarCatalogo(
        this.tipoRepresentacionModel,
        'valor',
      ),
      regimenes: await listarCatalogo(this.regimenModel, 'valor'),
      respuestas: await listarCatalogo(this.respuestaModel, 'respuesta'),
      sectores: await listarCatalogo(this.sectorModel, 'valor'),
      lugares: await listarCatalogo(this.lugarModel, 'valor'),
      entidades: await listarCatalogo(this.entidadModel, 'entidad'),
      paises: await listarCatalogo(this.paisModel, 'valor'),
    };
  }
}
