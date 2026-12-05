import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import {
  FideicomisoDto,
  LUGAR_EXTRANJERO,
  LUGAR_MEXICO,
  SECTOR_FIDEICOMISO_OTRO,
} from '../dto/fideicomisos.dto';
import { PERSONA_FISICA } from '../dto/intereses-b.comun';
import {
  LugarUbicacionIb,
  RegimenFiscalIb,
  SectorIb,
  TipoFideicomisoIb,
  TipoParticipacionFideicomisoIb,
  TipoRelacionIb,
} from '../modelos/catalogos-intereses-b.model';
import { Entidad, MotivoBaja } from '../modelos/catalogos.model';
import { Fideicomiso } from '../modelos/fideicomisos.model';
import { exigirCatalogo, unir } from './intereses-b.comun';
import { ManejadorTabla } from './manejador-tabla.base';

// Partes del fideicomiso: [tipo de persona, nombre física, RFC física, razón social, RFC moral].
const PARTES = [
  [
    'tipoPersonaFideicomiso',
    'nombrePersonaFisica',
    'rfcPersonaFisica',
    'nombrePersonaMoral',
    'rfcPersonaMoral',
  ],
  [
    'tipoPersonaFideicomitente',
    'nombreFideicomitenteFisica',
    'rfcFideicomitenteFisica',
    'nombreFideicomitenteMoral',
    'rfcFideicomitenteMoral',
  ],
  [
    'tipoPersonaFiduciario',
    'nombreFiduciarioFisica',
    'rfcFiduciarioFisica',
    'nombreFiduciarioMoral',
    'rfcFiduciarioMoral',
  ],
  [
    'tipoPersonaFideicomisario',
    'nombreFideicomisarioFisica',
    'rfcFideicomisarioFisica',
    'nombreFideicomisarioMoral',
    'rfcFideicomisarioMoral',
  ],
] as const;

// Fideicomisos (múltiple): tabla fideicomisos, filtrada por la declaración.
@Injectable()
export class FideicomisosManejador extends ManejadorTabla<Fideicomiso> {
  readonly clave: SeccionClave = 'fideicomisos';
  protected readonly clase = FideicomisoDto;

  constructor(
    @InjectModel(Fideicomiso, 'declaranet')
    protected readonly modelo: typeof Fideicomiso,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(TipoRelacionIb, 'declaranet')
    private readonly relacionModel: typeof TipoRelacionIb,
    @InjectModel(TipoFideicomisoIb, 'declaranet')
    private readonly tipoFideicomisoModel: typeof TipoFideicomisoIb,
    @InjectModel(TipoParticipacionFideicomisoIb, 'declaranet')
    private readonly tipoParticipacionModel: typeof TipoParticipacionFideicomisoIb,
    @InjectModel(RegimenFiscalIb, 'declaranet')
    private readonly regimenModel: typeof RegimenFiscalIb,
    @InjectModel(SectorIb, 'declaranet')
    private readonly sectorModel: typeof SectorIb,
    @InjectModel(LugarUbicacionIb, 'declaranet')
    private readonly lugarModel: typeof LugarUbicacionIb,
    @InjectModel(Entidad, 'declaranet')
    private readonly entidadModel: typeof Entidad,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object) {
    const d = dto as FideicomisoDto;
    await exigirCatalogo(
      this.relacionModel,
      d.tipoRelacionesId,
      'El titular de la participación no es válido',
    );
    await exigirCatalogo(
      this.tipoFideicomisoModel,
      d.tipoFideicomisosId,
      'El tipo de fideicomiso no es válido',
    );
    await exigirCatalogo(
      this.tipoParticipacionModel,
      d.tipoParticipacionFideicomisosId,
      'El tipo de participación no es válido',
    );
    for (const [tipo] of PARTES) {
      await exigirCatalogo(
        this.regimenModel,
        d[tipo],
        'El tipo de persona no es válido',
      );
    }
    await exigirCatalogo(
      this.sectorModel,
      d.sectoresId,
      'El sector no es válido',
    );
    await exigirCatalogo(
      this.lugarModel,
      d.lugaresUbicacionId,
      'El lugar donde se localiza el fideicomiso no es válido',
    );
    if (d.lugaresUbicacionId === LUGAR_MEXICO) {
      await exigirCatalogo(
        this.entidadModel,
        d.entidadesId,
        'La entidad federativa no es válida',
      );
    }
    return {
      tipoRelacionesId: d.tipoRelacionesId,
      tipoFideicomisosId: d.tipoFideicomisosId,
      tipoParticipacionFideicomisosId: d.tipoParticipacionFideicomisosId,
      tipoPersonaFideicomiso: d.tipoPersonaFideicomiso,
      nombrePersonaFisica: d.nombrePersonaFisica ?? null,
      rfcPersonaFisica: d.rfcPersonaFisica ?? null,
      nombrePersonaMoral: d.nombrePersonaMoral ?? null,
      rfcPersonaMoral: d.rfcPersonaMoral ?? null,
      tipoPersonaFideicomitente: d.tipoPersonaFideicomitente,
      nombreFideicomitenteFisica: d.nombreFideicomitenteFisica ?? null,
      rfcFideicomitenteFisica: d.rfcFideicomitenteFisica ?? null,
      nombreFideicomitenteMoral: d.nombreFideicomitenteMoral ?? null,
      rfcFideicomitenteMoral: d.rfcFideicomitenteMoral ?? null,
      tipoPersonaFiduciario: d.tipoPersonaFiduciario,
      nombreFiduciarioFisica: d.nombreFiduciarioFisica ?? null,
      rfcFiduciarioFisica: d.rfcFiduciarioFisica ?? null,
      nombreFiduciarioMoral: d.nombreFiduciarioMoral ?? null,
      rfcFiduciarioMoral: d.rfcFiduciarioMoral ?? null,
      tipoPersonaFideicomisario: d.tipoPersonaFideicomisario,
      nombreFideicomisarioFisica: d.nombreFideicomisarioFisica ?? null,
      rfcFideicomisarioFisica: d.rfcFideicomisarioFisica ?? null,
      nombreFideicomisarioMoral: d.nombreFideicomisarioMoral ?? null,
      rfcFideicomisarioMoral: d.rfcFideicomisarioMoral ?? null,
      sectoresId: d.sectoresId,
      especifiqueSector: d.especifiqueSector ?? null,
      lugaresUbicacionId: d.lugaresUbicacionId,
      entidadesId: d.entidadesId ?? null,
      pais: d.pais ?? null,
      aclaraciones: d.aclaraciones ?? null,
    };
  }

  // Limpia lo que no aplica: persona física o moral de cada parte, sector «otro» y lugar.
  protected antesDeGuardar(valores: Record<string, unknown>) {
    const v = { ...valores };
    for (const [tipo, nombreF, rfcF, nombreM, rfcM] of PARTES) {
      if (v[tipo] === PERSONA_FISICA) {
        v[nombreM] = null;
        v[rfcM] = null;
      } else {
        v[nombreF] = null;
        v[rfcF] = null;
      }
    }
    if (v.sectoresId !== SECTOR_FIDEICOMISO_OTRO) v.especifiqueSector = null;
    if (v.lugaresUbicacionId !== LUGAR_MEXICO) v.entidadesId = null;
    if (v.lugaresUbicacionId !== LUGAR_EXTRANJERO) v.pais = null;
    return v;
  }

  protected registro(f: Fideicomiso) {
    return {
      tipoRelacionesId: f.tipoRelacionesId,
      tipoFideicomisosId: f.tipoFideicomisosId,
      tipoParticipacionFideicomisosId: f.tipoParticipacionFideicomisosId,
      tipoPersonaFideicomiso: f.tipoPersonaFideicomiso,
      nombrePersonaFisica: f.nombrePersonaFisica,
      rfcPersonaFisica: f.rfcPersonaFisica,
      nombrePersonaMoral: f.nombrePersonaMoral,
      rfcPersonaMoral: f.rfcPersonaMoral,
      tipoPersonaFideicomitente: f.tipoPersonaFideicomitente,
      nombreFideicomitenteFisica: f.nombreFideicomitenteFisica,
      rfcFideicomitenteFisica: f.rfcFideicomitenteFisica,
      nombreFideicomitenteMoral: f.nombreFideicomitenteMoral,
      rfcFideicomitenteMoral: f.rfcFideicomitenteMoral,
      tipoPersonaFiduciario: f.tipoPersonaFiduciario,
      nombreFiduciarioFisica: f.nombreFiduciarioFisica,
      rfcFiduciarioFisica: f.rfcFiduciarioFisica,
      nombreFiduciarioMoral: f.nombreFiduciarioMoral,
      rfcFiduciarioMoral: f.rfcFiduciarioMoral,
      tipoPersonaFideicomisario: f.tipoPersonaFideicomisario,
      nombreFideicomisarioFisica: f.nombreFideicomisarioFisica,
      rfcFideicomisarioFisica: f.rfcFideicomisarioFisica,
      nombreFideicomisarioMoral: f.nombreFideicomisarioMoral,
      rfcFideicomisarioMoral: f.rfcFideicomisarioMoral,
      sectoresId: f.sectoresId,
      especifiqueSector: f.especifiqueSector,
      lugaresUbicacionId: f.lugaresUbicacionId,
      entidadesId: f.entidadesId,
      pais: f.pais,
      aclaraciones: f.aclaraciones,
      // Para la lista: nombre de la persona del fideicomiso (el index viejo lo llama «nombre del cliente»).
      nombreFideicomiso: unir(f.nombrePersonaFisica, f.nombrePersonaMoral),
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      tiposRelacion: await listarCatalogo(this.relacionModel, 'valor'),
      tiposFideicomiso: await listarCatalogo(
        this.tipoFideicomisoModel,
        'valor',
      ),
      tiposParticipacion: await listarCatalogo(
        this.tipoParticipacionModel,
        'valor',
      ),
      tiposPersona: await listarCatalogo(this.regimenModel, 'valor'),
      sectores: await listarCatalogo(this.sectorModel, 'valor'),
      lugares: await listarCatalogo(this.lugarModel, 'valor'),
      entidades: await listarCatalogo(this.entidadModel, 'entidad'),
    };
  }
}
