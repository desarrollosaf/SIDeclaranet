import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import { esFechaFutura, PERSONA_FISICA } from '../dto/intereses-b.comun';
import {
  AMBITO_NO_OFRECIDO_VIAJE,
  AMBITO_PRIVADO_VIAJE,
  AMBITO_PUBLICO_VIAJE,
  MOTIVO_OTRO_VIAJE,
  PARENTESCO_NO_OFRECIDO_VIAJE,
  PARENTESCO_OTRO_VIAJE,
  PATRON_RFC_TERCERO,
  SECTOR_OTRO_VIAJE,
  ViajeDto,
} from '../dto/viajes.dto';
import {
  AmbitoSectorIb,
  EntePublicoIb,
  ExtranjeroIb,
  MotivoViajeIb,
  NivelOrdenGobiernoIb,
  ParentescoRelacionIb,
  RegimenFiscalIb,
  SectorIb,
  TipoMonedaIb,
} from '../modelos/catalogos-intereses-b.model';
import { MENSAJE_RFC_FISICA, MENSAJE_RFC_MORAL } from '../dto/validadores';
import { MotivoBaja } from '../modelos/catalogos.model';
import { Viaje } from '../modelos/viajes.model';
import { exigirCatalogo, listarMonedas, unir } from './intereses-b.comun';
import { ManejadorTabla } from './manejador-tabla.base';

// Viajes financiados por terceros (múltiple): tabla viajes, filtrada por la declaración.
@Injectable()
export class ViajesManejador extends ManejadorTabla<Viaje> {
  readonly clave: SeccionClave = 'viajes';
  protected readonly clase = ViajeDto;

  constructor(
    @InjectModel(Viaje, 'declaranet')
    protected readonly modelo: typeof Viaje,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(ParentescoRelacionIb, 'declaranet')
    private readonly parentescoModel: typeof ParentescoRelacionIb,
    @InjectModel(RegimenFiscalIb, 'declaranet')
    private readonly regimenModel: typeof RegimenFiscalIb,
    @InjectModel(AmbitoSectorIb, 'declaranet')
    private readonly ambitoModel: typeof AmbitoSectorIb,
    @InjectModel(NivelOrdenGobiernoIb, 'declaranet')
    private readonly nivelModel: typeof NivelOrdenGobiernoIb,
    @InjectModel(EntePublicoIb, 'declaranet')
    private readonly enteModel: typeof EntePublicoIb,
    @InjectModel(SectorIb, 'declaranet')
    private readonly sectorModel: typeof SectorIb,
    @InjectModel(ExtranjeroIb, 'declaranet')
    private readonly lugarModel: typeof ExtranjeroIb,
    @InjectModel(MotivoViajeIb, 'declaranet')
    private readonly motivoModel: typeof MotivoViajeIb,
    @InjectModel(TipoMonedaIb, 'declaranet')
    private readonly monedaModel: typeof TipoMonedaIb,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object) {
    const d = dto as ViajeDto;
    if (esFechaFutura(d.cumpleanosPariente)) {
      throw new BadRequestException(
        'La fecha de nacimiento no puede ser posterior a hoy',
      );
    }
    if (d.tipoResponsableId === PARENTESCO_NO_OFRECIDO_VIAJE) {
      throw new BadRequestException(
        'La relación con el declarante no es válida',
      );
    }
    if (d.ambitoTerceroId === AMBITO_NO_OFRECIDO_VIAJE) {
      throw new BadRequestException('El ámbito del tercero no es válido');
    }
    // El RFC del tercero sigue el tipo de persona: física 10 o 13 caracteres, moral 12.
    const fisica = d.tipoTerceroId === PERSONA_FISICA;
    const patron = fisica
      ? PATRON_RFC_TERCERO.fisica
      : PATRON_RFC_TERCERO.moral;
    if (!patron.test(d.rfcTercero)) {
      throw new BadRequestException(
        fisica ? MENSAJE_RFC_FISICA : MENSAJE_RFC_MORAL,
      );
    }
    await exigirCatalogo(
      this.parentescoModel,
      d.tipoResponsableId,
      'La relación con el declarante no es válida',
    );
    await exigirCatalogo(
      this.regimenModel,
      d.tipoTerceroId,
      'El tipo del tercero no es válido',
    );
    await exigirCatalogo(
      this.ambitoModel,
      d.ambitoTerceroId,
      'El ámbito del tercero no es válido',
    );
    if (d.ambitoTerceroId === AMBITO_PUBLICO_VIAJE) {
      await exigirCatalogo(
        this.nivelModel,
        d.nivelGobiernoId,
        'El nivel / orden de gobierno no es válido',
      );
      await exigirCatalogo(
        this.enteModel,
        d.nombreEntePublicoId,
        'El nombre del ente público no es válido',
      );
    }
    if (d.ambitoTerceroId === AMBITO_PRIVADO_VIAJE) {
      await exigirCatalogo(
        this.sectorModel,
        d.sectorProductivoId,
        'El sector productivo no es válido',
      );
    }
    await exigirCatalogo(
      this.lugarModel,
      d.lugarViajeId,
      'El lugar del viaje no es válido',
    );
    await exigirCatalogo(
      this.motivoModel,
      d.motivoViajeId,
      'El motivo del viaje no es válido',
    );
    await exigirCatalogo(
      this.monedaModel,
      d.tipoMonedaId,
      'El tipo de moneda no es válido',
    );
    return {
      nombrePariente: d.nombrePariente,
      primerApellido: d.primerApellido,
      segundoApellido: d.segundoApellido ?? null,
      cumpleanosPariente: d.cumpleanosPariente,
      rfcPariente: d.rfcPariente,
      tipoResponsableId: d.tipoResponsableId,
      especifiqueOtroResponsable: d.especifiqueOtroResponsable ?? null,
      tipoTerceroId: d.tipoTerceroId,
      nombreTercero: d.nombreTercero ?? null,
      razonSocialTercero: d.razonSocialTercero ?? null,
      rfcTercero: d.rfcTercero,
      ambitoTerceroId: d.ambitoTerceroId,
      especifiqueAmbito: d.especifiqueAmbito ?? null,
      nivelGobiernoId: d.nivelGobiernoId ?? null,
      nombreEntePublicoId:
        d.nombreEntePublicoId == null ? null : String(d.nombreEntePublicoId),
      nombreAdscripcion: d.nombreAdscripcion ?? null,
      empleoCargo: d.empleoCargo ?? null,
      sectorProductivoId: d.sectorProductivoId ?? null,
      especifiqueSector: d.especifiqueSector ?? null,
      lugarViajeId: d.lugarViajeId,
      motivoViajeId: d.motivoViajeId,
      especifiqueOtroMotivo: d.especifiqueOtroMotivo ?? null,
      montoViaje: d.montoViaje,
      tipoMonedaId: d.tipoMonedaId,
      observacionesViajes: d.observacionesViajes ?? null,
    };
  }

  // Limpia lo que no aplica según la relación, el tipo de tercero, su ámbito y el motivo.
  protected antesDeGuardar(valores: Record<string, unknown>) {
    const v = { ...valores };
    if (v.tipoResponsableId !== PARENTESCO_OTRO_VIAJE) {
      v.especifiqueOtroResponsable = null;
    }
    if (v.tipoTerceroId === PERSONA_FISICA) v.razonSocialTercero = null;
    else v.nombreTercero = null;
    if (v.ambitoTerceroId !== AMBITO_PUBLICO_VIAJE) {
      v.nivelGobiernoId = null;
      v.nombreEntePublicoId = null;
      v.nombreAdscripcion = null;
      v.empleoCargo = null;
    }
    if (v.ambitoTerceroId !== AMBITO_PRIVADO_VIAJE) {
      v.sectorProductivoId = null;
      v.especifiqueSector = null;
    } else if (v.sectorProductivoId !== SECTOR_OTRO_VIAJE) {
      v.especifiqueSector = null;
    }
    if (
      v.ambitoTerceroId === AMBITO_PUBLICO_VIAJE ||
      v.ambitoTerceroId === AMBITO_PRIVADO_VIAJE
    ) {
      v.especifiqueAmbito = null;
    }
    if (v.motivoViajeId !== MOTIVO_OTRO_VIAJE) v.especifiqueOtroMotivo = null;
    return v;
  }

  protected registro(f: Viaje) {
    return {
      nombrePariente: f.nombrePariente,
      primerApellido: f.primerApellido,
      segundoApellido: f.segundoApellido,
      cumpleanosPariente: f.cumpleanosPariente,
      rfcPariente: f.rfcPariente,
      tipoResponsableId: f.tipoResponsableId,
      especifiqueOtroResponsable: f.especifiqueOtroResponsable,
      tipoTerceroId: f.tipoTerceroId,
      nombreTercero: f.nombreTercero,
      razonSocialTercero: f.razonSocialTercero,
      rfcTercero: f.rfcTercero,
      ambitoTerceroId: f.ambitoTerceroId,
      especifiqueAmbito: f.especifiqueAmbito,
      nivelGobiernoId: f.nivelGobiernoId,
      nombreEntePublicoId:
        f.nombreEntePublicoId == null ? null : Number(f.nombreEntePublicoId),
      nombreAdscripcion: f.nombreAdscripcion,
      empleoCargo: f.empleoCargo,
      sectorProductivoId: f.sectorProductivoId,
      especifiqueSector: f.especifiqueSector,
      lugarViajeId: f.lugarViajeId,
      motivoViajeId: f.motivoViajeId,
      especifiqueOtroMotivo: f.especifiqueOtroMotivo,
      montoViaje: f.montoViaje,
      tipoMonedaId: f.tipoMonedaId,
      observacionesViajes: f.observacionesViajes,
      // Para la lista (nombre completo del beneficiario como el index viejo).
      nombreBeneficiario: unir(
        f.nombrePariente,
        f.primerApellido,
        f.segundoApellido,
      ),
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      relaciones: await listarCatalogo(
        this.parentescoModel,
        'valor',
        'nombre',
        { id: { [Op.ne]: PARENTESCO_NO_OFRECIDO_VIAJE } },
      ),
      tiposTercero: await listarCatalogo(this.regimenModel, 'valor'),
      ambitosTercero: await listarCatalogo(this.ambitoModel, 'valor', 'id', {
        id: { [Op.ne]: AMBITO_NO_OFRECIDO_VIAJE },
      }),
      nivelesGobierno: await listarCatalogo(this.nivelModel, 'valor'),
      entesPublicos: await listarCatalogo(this.enteModel, 'valor'),
      sectores: await listarCatalogo(this.sectorModel, 'valor'),
      lugaresViaje: await listarCatalogo(this.lugarModel, 'valor'),
      motivosViaje: await listarCatalogo(this.motivoModel, 'valor'),
      monedas: await listarMonedas(this.monedaModel),
    };
  }
}
