import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import { LUGAR_MEXICO, SI } from '../dto/intereses-a.dto';
import {
  INSTITUCION_OTRA,
  TomaDecisionesDto,
} from '../dto/toma-decisiones.dto';
import { Entidad, MotivoBaja } from '../modelos/catalogos.model';
import {
  LugarUbicacionIa,
  TipoInstitucionIa,
  TipoRelacionIa,
} from '../modelos/catalogos-intereses-a.model';
import { ParticipacionDecision } from '../modelos/toma-decisiones.model';
import {
  exigirCatalogo,
  exigirCatalogoSiHay,
  exigirFechaNoFutura,
  siAplica,
} from './intereses-a.comun';
import { ManejadorTabla } from './manejador-tabla.base';

// Participación en la toma de decisiones de instituciones (múltiple), tabla participacions.
@Injectable()
export class TomaDecisionesManejador extends ManejadorTabla<ParticipacionDecision> {
  readonly clave: SeccionClave = 'toma-decisiones';
  protected readonly clase = TomaDecisionesDto;

  constructor(
    @InjectModel(ParticipacionDecision, 'declaranet')
    protected readonly modelo: typeof ParticipacionDecision,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(TipoRelacionIa, 'declaranet')
    private readonly tipoRelacionModel: typeof TipoRelacionIa,
    @InjectModel(TipoInstitucionIa, 'declaranet')
    private readonly tipoInstitucionModel: typeof TipoInstitucionIa,
    @InjectModel(LugarUbicacionIa, 'declaranet')
    private readonly lugarModel: typeof LugarUbicacionIa,
    @InjectModel(Entidad, 'declaranet')
    private readonly entidadModel: typeof Entidad,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object) {
    const d = dto as TomaDecisionesDto;
    await exigirCatalogo(
      this.tipoRelacionModel,
      d.tipoRelacionesId,
      'El titular de la participación no es válido',
    );
    await exigirCatalogo(
      this.tipoInstitucionModel,
      d.tipoInstitucionesId,
      'El tipo de institución no es válido',
    );
    await exigirCatalogo(
      this.lugarModel,
      d.lugaresUbicacionId,
      'El lugar donde se ubica no es válido',
    );
    await exigirCatalogoSiHay(
      this.entidadModel,
      d.entidadesId,
      'La entidad federativa no es válida',
    );
    exigirFechaNoFutura(
      d.fechaInicio,
      'La fecha es mayor a la fecha de registro, favor de comprobar',
    );
    return {
      tipoRelacionesId: d.tipoRelacionesId,
      tipoInstitucionesId: d.tipoInstitucionesId,
      especifiqueInstitucion: d.especifiqueInstitucion ?? null,
      nombreInstitucion: d.nombreInstitucion,
      rfc: d.rfc,
      puestoRol: d.puestoRol,
      fechaInicio: d.fechaInicio,
      // La columna del sistema viejo es texto: '1' sí, '2' no.
      remuneracion: String(d.remuneracion),
      montoMensual: d.montoMensual ?? null,
      lugaresUbicacionId: d.lugaresUbicacionId,
      entidadesId: d.entidadesId ?? null,
      pais: d.pais ?? null,
      aclaraciones: d.aclaraciones ?? null,
    };
  }

  protected antesDeGuardar(v: Record<string, unknown>) {
    const mexico = v.lugaresUbicacionId === LUGAR_MEXICO;
    return {
      ...v,
      especifiqueInstitucion: siAplica(
        v.tipoInstitucionesId === INSTITUCION_OTRA,
        v.especifiqueInstitucion,
      ),
      montoMensual: siAplica(v.remuneracion === String(SI), v.montoMensual),
      entidadesId: siAplica(mexico, v.entidadesId),
      pais: siAplica(!mexico, v.pais),
    };
  }

  protected registro(f: ParticipacionDecision) {
    return {
      tipoRelacionesId: f.tipoRelacionesId,
      tipoInstitucionesId: f.tipoInstitucionesId,
      especifiqueInstitucion: f.especifiqueInstitucion,
      nombreInstitucion: f.nombreInstitucion,
      rfc: f.rfc,
      puestoRol: f.puestoRol,
      fechaInicio: f.fechaInicio,
      remuneracion: f.remuneracion == null ? null : Number(f.remuneracion),
      montoMensual: f.montoMensual,
      lugaresUbicacionId: f.lugaresUbicacionId,
      entidadesId: f.entidadesId,
      pais: f.pais,
      aclaraciones: f.aclaraciones,
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      titulares: await listarCatalogo(this.tipoRelacionModel, 'valor'),
      instituciones: await listarCatalogo(this.tipoInstitucionModel, 'valor'),
      lugares: await listarCatalogo(this.lugarModel, 'valor'),
      entidades: await listarCatalogo(this.entidadModel, 'entidad'),
    };
  }
}
