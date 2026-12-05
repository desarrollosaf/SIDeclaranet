import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import {
  CLIENTE_FISICA,
  CLIENTE_MORAL,
  ClientePrincipalDto,
  RESIDE_EXTRANJERO,
  RESIDE_MEXICO,
} from '../dto/clientes-principales.dto';
import { SECTOR_OTRO, SI } from '../dto/intereses-a.dto';
import { Entidad, MotivoBaja, Respuesta } from '../modelos/catalogos.model';
import {
  LugarDondeResideIa,
  RegimenFiscalIa,
  SectorIa,
  TipoRelacionIa,
} from '../modelos/catalogos-intereses-a.model';
import { Cliente } from '../modelos/clientes-principales.model';
import {
  exigirCatalogo,
  exigirCatalogoSiHay,
  listarSin,
  siAplica,
} from './intereses-a.comun';
import { ManejadorTabla } from './manejador-tabla.base';

// El formulario viejo no ofrece la respuesta 2 en «¿realiza actividad lucrativa?».
const RESPUESTA_EXCLUIDA = [2];

// Clientes principales (múltiple), tabla clientes.
@Injectable()
export class ClientesPrincipalesManejador extends ManejadorTabla<Cliente> {
  readonly clave: SeccionClave = 'clientes-principales';
  protected readonly clase = ClientePrincipalDto;

  constructor(
    @InjectModel(Cliente, 'declaranet')
    protected readonly modelo: typeof Cliente,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(Respuesta, 'declaranet')
    private readonly respuestaModel: typeof Respuesta,
    @InjectModel(TipoRelacionIa, 'declaranet')
    private readonly titularModel: typeof TipoRelacionIa,
    @InjectModel(RegimenFiscalIa, 'declaranet')
    private readonly regimenModel: typeof RegimenFiscalIa,
    @InjectModel(SectorIa, 'declaranet')
    private readonly sectorModel: typeof SectorIa,
    @InjectModel(LugarDondeResideIa, 'declaranet')
    private readonly lugarModel: typeof LugarDondeResideIa,
    @InjectModel(Entidad, 'declaranet')
    private readonly entidadModel: typeof Entidad,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object) {
    const d = dto as ClientePrincipalDto;
    await exigirCatalogo(
      this.respuestaModel,
      d.respuestasId,
      'La respuesta sobre actividad lucrativa no es válida',
      RESPUESTA_EXCLUIDA,
    );
    await exigirCatalogoSiHay(
      this.titularModel,
      d.tipoRelacionesId,
      'El titular de la actividad lucrativa no es válido',
    );
    await exigirCatalogoSiHay(
      this.regimenModel,
      d.regimenFiscalId,
      'El tipo de cliente principal no es válido',
    );
    await exigirCatalogoSiHay(
      this.sectorModel,
      d.sectoresId,
      'El sector productivo no es válido',
    );
    await exigirCatalogoSiHay(
      this.lugarModel,
      d.lugarDondeResidesId,
      'El lugar donde se ubica no es válido',
    );
    await exigirCatalogoSiHay(
      this.entidadModel,
      d.entidadesId,
      'La entidad federativa no es válida',
    );
    return {
      respuestasId: d.respuestasId,
      tipoRelacionesId: d.tipoRelacionesId ?? null,
      nombreEmpresa: d.nombreEmpresa ?? null,
      rfc: d.rfc ?? null,
      regimenFiscalId: d.regimenFiscalId ?? null,
      nombreCliente: d.nombreCliente ?? null,
      rfcCliente: d.rfcCliente ?? null,
      nombreClienteMoral: d.nombreClienteMoral ?? null,
      rfcClienteMoral: d.rfcClienteMoral ?? null,
      sectoresId: d.sectoresId ?? null,
      sectorEspecifique: d.sectorEspecifique ?? null,
      montoBeneficio: d.montoBeneficio ?? null,
      lugarDondeResidesId: d.lugarDondeResidesId ?? null,
      entidadesId: d.entidadesId ?? null,
      pais: d.pais ?? null,
      aclaraciones: d.aclaraciones ?? null,
    };
  }

  // Sin actividad lucrativa no se guarda nada más; el resto depende del tipo de cliente y lugar.
  protected antesDeGuardar(v: Record<string, unknown>) {
    const hay = v.respuestasId === SI;
    const fisica = hay && v.regimenFiscalId === CLIENTE_FISICA;
    const moral = hay && v.regimenFiscalId === CLIENTE_MORAL;
    return {
      ...v,
      tipoRelacionesId: siAplica(hay, v.tipoRelacionesId),
      nombreEmpresa: siAplica(hay, v.nombreEmpresa),
      rfc: siAplica(hay, v.rfc),
      regimenFiscalId: siAplica(hay, v.regimenFiscalId),
      nombreCliente: siAplica(fisica, v.nombreCliente),
      rfcCliente: siAplica(fisica, v.rfcCliente),
      nombreClienteMoral: siAplica(moral, v.nombreClienteMoral),
      rfcClienteMoral: siAplica(moral, v.rfcClienteMoral),
      sectoresId: siAplica(hay, v.sectoresId),
      sectorEspecifique: siAplica(
        hay && v.sectoresId === SECTOR_OTRO,
        v.sectorEspecifique,
      ),
      montoBeneficio: siAplica(hay, v.montoBeneficio),
      lugarDondeResidesId: siAplica(hay, v.lugarDondeResidesId),
      entidadesId: siAplica(
        hay && v.lugarDondeResidesId === RESIDE_MEXICO,
        v.entidadesId,
      ),
      pais: siAplica(
        hay && v.lugarDondeResidesId === RESIDE_EXTRANJERO,
        v.pais,
      ),
    };
  }

  protected registro(f: Cliente) {
    return {
      respuestasId: f.respuestasId,
      tipoRelacionesId: f.tipoRelacionesId,
      nombreEmpresa: f.nombreEmpresa,
      rfc: f.rfc,
      regimenFiscalId: f.regimenFiscalId,
      nombreCliente: f.nombreCliente,
      rfcCliente: f.rfcCliente,
      nombreClienteMoral: f.nombreClienteMoral,
      rfcClienteMoral: f.rfcClienteMoral,
      sectoresId: f.sectoresId,
      sectorEspecifique: f.sectorEspecifique,
      montoBeneficio: f.montoBeneficio,
      lugarDondeResidesId: f.lugarDondeResidesId,
      entidadesId: f.entidadesId,
      pais: f.pais,
      aclaraciones: f.aclaraciones,
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      respuestas: await listarSin(
        this.respuestaModel,
        'respuesta',
        RESPUESTA_EXCLUIDA,
      ),
      titulares: await listarCatalogo(this.titularModel, 'valor'),
      regimenes: await listarCatalogo(this.regimenModel, 'valor'),
      sectores: await listarCatalogo(this.sectorModel, 'valor'),
      lugares: await listarCatalogo(this.lugarModel, 'valor'),
      entidades: await listarCatalogo(this.entidadModel, 'entidad'),
    };
  }
}
