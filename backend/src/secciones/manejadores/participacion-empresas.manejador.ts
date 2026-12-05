import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import { LUGAR_MEXICO, SECTOR_OTRO, SI } from '../dto/intereses-a.dto';
import {
  ParticipacionEmpresaDto,
  TITULAR_OTRO,
} from '../dto/participacion-empresas.dto';
import {
  Entidad,
  MotivoBaja,
  Pais,
  Respuesta,
} from '../modelos/catalogos.model';
import {
  LugarUbicacionIa,
  RelacionTransmisorIa,
  SectorIa,
  TipoModalidadIa,
  TipoParticipacionIa,
  TipoSociedadIa,
} from '../modelos/catalogos-intereses-a.model';
import { ParticipacionEmpresa } from '../modelos/participacion-empresas.model';
import {
  exigirCatalogo,
  exigirCatalogoSiHay,
  listarSin,
  siAplica,
} from './intereses-a.comun';
import { ManejadorTabla } from './manejador-tabla.base';

// «Titular de la participación» no ofrece el id 19 (como el formulario viejo).
const TITULAR_EXCLUIDO = [19];

// Participación en empresas, sociedades o asociaciones (múltiple).
@Injectable()
export class ParticipacionEmpresasManejador extends ManejadorTabla<ParticipacionEmpresa> {
  readonly clave: SeccionClave = 'participacion-empresas';
  protected readonly clase = ParticipacionEmpresaDto;

  constructor(
    @InjectModel(ParticipacionEmpresa, 'declaranet')
    protected readonly modelo: typeof ParticipacionEmpresa,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(RelacionTransmisorIa, 'declaranet')
    private readonly titularModel: typeof RelacionTransmisorIa,
    @InjectModel(TipoParticipacionIa, 'declaranet')
    private readonly tipoParticipacionModel: typeof TipoParticipacionIa,
    @InjectModel(TipoSociedadIa, 'declaranet')
    private readonly tipoSociedadModel: typeof TipoSociedadIa,
    @InjectModel(TipoModalidadIa, 'declaranet')
    private readonly tipoModalidadModel: typeof TipoModalidadIa,
    @InjectModel(Respuesta, 'declaranet')
    private readonly respuestaModel: typeof Respuesta,
    @InjectModel(LugarUbicacionIa, 'declaranet')
    private readonly lugarModel: typeof LugarUbicacionIa,
    @InjectModel(SectorIa, 'declaranet')
    private readonly sectorModel: typeof SectorIa,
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
    const d = dto as ParticipacionEmpresaDto;
    await exigirCatalogo(
      this.titularModel,
      d.relacionTransmisoresId,
      'El titular de la participación no es válido',
      TITULAR_EXCLUIDO,
    );
    await exigirCatalogo(
      this.tipoParticipacionModel,
      d.tipoParticipacionId,
      'El tipo de participación no es válido',
    );
    await exigirCatalogo(
      this.tipoSociedadModel,
      d.tipoSociedadId,
      'El tipo de sociedad no es válido',
    );
    await exigirCatalogo(
      this.tipoModalidadModel,
      d.tipoModalidadId,
      'La modalidad de la participación no es válida',
    );
    await exigirCatalogo(
      this.respuestaModel,
      d.tipoRespuestaId,
      'La respuesta sobre remuneración no es válida',
    );
    await exigirCatalogo(
      this.lugarModel,
      d.partUbicacionId,
      'El lugar donde se ubica no es válido',
    );
    await exigirCatalogo(
      this.sectorModel,
      d.sectorProductivoId,
      'El sector productivo no es válido',
    );
    await exigirCatalogoSiHay(
      this.entidadModel,
      d.entidadId,
      'La entidad federativa no es válida',
    );
    await exigirCatalogoSiHay(this.paisModel, d.paisId, 'El país no es válido');
    return {
      relacionTransmisoresId: d.relacionTransmisoresId,
      participacionOtro: d.participacionOtro ?? null,
      nombreEmpresa: d.nombreEmpresa,
      rfcEmpresa: d.rfcEmpresa,
      porcentaje: d.porcentaje,
      tipoParticipacionId: d.tipoParticipacionId,
      tipoSociedadId: d.tipoSociedadId,
      especifiqueSociedad: d.especifiqueSociedad,
      tipoModalidadId: d.tipoModalidadId,
      tipoRespuestaId: d.tipoRespuestaId,
      montoMensual: d.montoMensual ?? null,
      partUbicacionId: d.partUbicacionId,
      sectorProductivoId: d.sectorProductivoId,
      especSector: d.especSector ?? null,
      entidadId: d.entidadId ?? null,
      paisId: d.paisId ?? null,
      observaciones: d.observaciones ?? null,
    };
  }

  // Limpia lo que no aplica según las respuestas (el servidor manda, no el cliente).
  protected antesDeGuardar(v: Record<string, unknown>) {
    const mexico = v.partUbicacionId === LUGAR_MEXICO;
    return {
      ...v,
      participacionOtro: siAplica(
        v.relacionTransmisoresId === TITULAR_OTRO,
        v.participacionOtro,
      ),
      montoMensual: siAplica(v.tipoRespuestaId === SI, v.montoMensual),
      especSector: siAplica(
        v.sectorProductivoId === SECTOR_OTRO,
        v.especSector,
      ),
      entidadId: siAplica(mexico, v.entidadId),
      paisId: siAplica(!mexico, v.paisId),
    };
  }

  protected registro(f: ParticipacionEmpresa) {
    return {
      relacionTransmisoresId: f.relacionTransmisoresId,
      participacionOtro: f.participacionOtro,
      nombreEmpresa: f.nombreEmpresa,
      rfcEmpresa: f.rfcEmpresa,
      porcentaje: f.porcentaje,
      tipoParticipacionId: f.tipoParticipacionId,
      tipoSociedadId: f.tipoSociedadId,
      especifiqueSociedad: f.especifiqueSociedad,
      tipoModalidadId: f.tipoModalidadId,
      tipoRespuestaId: f.tipoRespuestaId,
      montoMensual: f.montoMensual,
      partUbicacionId: f.partUbicacionId,
      sectorProductivoId: f.sectorProductivoId,
      especSector: f.especSector,
      entidadId: f.entidadId,
      paisId: f.paisId,
      observaciones: f.observaciones,
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      titulares: await listarSin(
        this.titularModel,
        'valor',
        TITULAR_EXCLUIDO,
        'nombre',
      ),
      tiposParticipacion: await listarCatalogo(
        this.tipoParticipacionModel,
        'valor',
      ),
      tiposSociedad: await listarCatalogo(this.tipoSociedadModel, 'valor'),
      modalidades: await listarCatalogo(this.tipoModalidadModel, 'valor'),
      respuestas: await listarCatalogo(this.respuestaModel, 'respuesta'),
      lugares: await listarCatalogo(this.lugarModel, 'valor'),
      sectores: await listarCatalogo(this.sectorModel, 'valor'),
      entidades: await listarCatalogo(this.entidadModel, 'entidad'),
      paises: await listarCatalogo(this.paisModel, 'valor'),
    };
  }
}
