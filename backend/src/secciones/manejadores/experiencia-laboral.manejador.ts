import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import {
  AMBITO_NO_DISPONIBLE,
  AMBITO_PUBLICO,
  REGIMEN_PERSONA_FISICA,
  SECTOR_OTRO,
  TIPO_DECLARACION,
} from '../constantes-patrimonial';
import { ExperienciaLaboralDto } from '../dto/experiencia-laboral.dto';
import {
  MENSAJE_RFC_FISICA,
  MENSAJE_RFC_MORAL,
  RFC_FISICA,
  RFC_MORAL,
} from '../dto/validadores';
import { MotivoBaja } from '../modelos/catalogos.model';
import {
  AmbitoPublico,
  AmbitoSector,
  LugarUbicacion,
  NivelOrdenGobierno,
  RegimenFiscal,
  Sector,
} from '../modelos/catalogos-patrimonial.model';
import { ExperienciaLaboral } from '../modelos/experiencia-laboral.model';
import { exigirCatalogo } from './ayudas-patrimonial';
import { ManejadorTabla } from './manejador-tabla.base';

// Experiencia laboral (últimos cinco empleos): múltiple, polimórfica de la declaración.
@Injectable()
export class ExperienciaLaboralManejador extends ManejadorTabla<ExperienciaLaboral> {
  readonly clave: SeccionClave = 'experiencia-laboral';
  protected readonly clase = ExperienciaLaboralDto;
  // La tabla usa motivo_baja_id (no motivo_bajas_id).
  protected readonly columnaMotivoId = 'motivoBajaId';

  constructor(
    @InjectModel(ExperienciaLaboral, 'declaranet')
    protected readonly modelo: typeof ExperienciaLaboral,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(AmbitoSector, 'declaranet')
    private readonly ambitoSectorModel: typeof AmbitoSector,
    @InjectModel(RegimenFiscal, 'declaranet')
    private readonly regimenModel: typeof RegimenFiscal,
    @InjectModel(NivelOrdenGobierno, 'declaranet')
    private readonly nivelGobiernoModel: typeof NivelOrdenGobierno,
    @InjectModel(AmbitoPublico, 'declaranet')
    private readonly ambitoPublicoModel: typeof AmbitoPublico,
    @InjectModel(Sector, 'declaranet')
    private readonly sectorModel: typeof Sector,
    @InjectModel(LugarUbicacion, 'declaranet')
    private readonly lugarModel: typeof LugarUbicacion,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return {
      experienciableId: declaracion.id,
      experienciableType: TIPO_DECLARACION,
    };
  }

  protected async columnas(dto: object) {
    const d = dto as ExperienciaLaboralDto;
    await exigirCatalogo(
      this.ambitoSectorModel,
      d.ambitoSectorId,
      'El ámbito / sector no es válido',
    );
    await exigirCatalogo(
      this.regimenModel,
      d.regimenFiscalId,
      'El tipo de empleador no es válido',
    );
    await exigirCatalogo(
      this.nivelGobiernoModel,
      d.nivelOrdenGobiernoId,
      'El nivel / orden de gobierno no es válido',
    );
    await exigirCatalogo(
      this.ambitoPublicoModel,
      d.ambitoPublicoId,
      'El ámbito público no es válido',
    );
    await exigirCatalogo(
      this.sectorModel,
      d.sectorId,
      'El sector no es válido',
    );
    await exigirCatalogo(
      this.lugarModel,
      d.lugaresUbicacionId,
      'El lugar donde se ubica no es válido',
    );
    if (d.fechaEgreso < d.fechaIngreso) {
      throw new BadRequestException(
        'La fecha de egreso no puede ser anterior a la de ingreso',
      );
    }
    // Persona física: RFC de 10 o 13 caracteres (la homoclave es opcional); moral: de 12.
    if (d.rfc) {
      const fisica = Number(d.regimenFiscalId) === REGIMEN_PERSONA_FISICA;
      if (!(fisica ? RFC_FISICA : RFC_MORAL).test(d.rfc)) {
        throw new BadRequestException(
          fisica ? MENSAJE_RFC_FISICA : MENSAJE_RFC_MORAL,
        );
      }
    }
    return {
      ambitoSectorId: d.ambitoSectorId,
      regimenFiscalId: d.regimenFiscalId ?? null,
      nombreEmpresa: d.nombreEmpresa ?? null,
      rfc: d.rfc ?? null,
      area: d.area ?? null,
      puesto: d.puesto ?? null,
      sectorId: d.sectorId ?? null,
      especifiqueOtroSector: d.especifiqueOtroSector ?? null,
      nivelOrdenGobiernoId: d.nivelOrdenGobiernoId ?? null,
      ambitoPublicoId: d.ambitoPublicoId ?? null,
      entePublico: d.entePublico ?? null,
      areaAdscripcion: d.areaAdscripcion ?? null,
      cargoComision: d.cargoComision ?? null,
      funcionPricipal: d.funcionPrincipal ?? null,
      fechaIngreso: d.fechaIngreso,
      fechaEgreso: d.fechaEgreso,
      lugaresUbicacionId: d.lugaresUbicacionId,
      observaciones: d.observaciones ?? null,
    };
  }

  // Limpia los campos del ámbito que no se eligió (el JS viejo los vaciaba al cambiar).
  protected antesDeGuardar(valores: Record<string, unknown>) {
    const salida = { ...valores };
    if (Number(valores['ambitoSectorId']) === AMBITO_PUBLICO) {
      for (const c of [
        'regimenFiscalId',
        'nombreEmpresa',
        'rfc',
        'area',
        'puesto',
        'sectorId',
        'especifiqueOtroSector',
      ]) {
        salida[c] = null;
      }
    } else if (Number(valores['ambitoSectorId']) === AMBITO_NO_DISPONIBLE) {
      // Ámbito 4: solo fechas y lugar.
      for (const c of [
        'regimenFiscalId',
        'nombreEmpresa',
        'rfc',
        'area',
        'puesto',
        'sectorId',
        'especifiqueOtroSector',
        'nivelOrdenGobiernoId',
        'ambitoPublicoId',
        'entePublico',
        'areaAdscripcion',
        'cargoComision',
        'funcionPrincipal',
      ]) {
        salida[c] = null;
      }
    } else {
      for (const c of [
        'nivelOrdenGobiernoId',
        'ambitoPublicoId',
        'entePublico',
        'areaAdscripcion',
        'cargoComision',
      ]) {
        salida[c] = null;
      }
      if (Number(valores['sectorId']) !== SECTOR_OTRO) {
        salida['especifiqueOtroSector'] = null;
      }
    }
    return salida;
  }

  protected registro(f: ExperienciaLaboral) {
    const publico = Number(f.ambitoSectorId) === AMBITO_PUBLICO;
    return {
      ambitoSectorId: f.ambitoSectorId,
      regimenFiscalId: f.regimenFiscalId,
      nombreEmpresa: f.nombreEmpresa,
      rfc: f.rfc,
      area: f.area,
      puesto: f.puesto,
      sectorId: f.sectorId,
      especifiqueOtroSector: f.especifiqueOtroSector,
      nivelOrdenGobiernoId: f.nivelOrdenGobiernoId,
      ambitoPublicoId: f.ambitoPublicoId,
      entePublico: f.entePublico,
      areaAdscripcion: f.areaAdscripcion,
      cargoComision: f.cargoComision,
      funcionPrincipal: f.funcionPricipal,
      fechaIngreso: f.fechaIngreso,
      fechaEgreso: f.fechaEgreso,
      lugaresUbicacionId: f.lugaresUbicacionId,
      observaciones: f.observaciones,
      // Columnas de la lista (como el index viejo).
      nombre: publico ? f.entePublico : f.nombreEmpresa,
      cargoPuesto: [f.puesto, f.cargoComision].filter(Boolean).join(' '),
      periodo: `${f.fechaIngreso ?? ''} - ${f.fechaEgreso ?? ''}`,
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      // El viejo oculta el ámbito 4 de la lista.
      ambitosSectores: await listarCatalogo(
        this.ambitoSectorModel,
        'valor',
        'id',
        { id: { [Op.ne]: AMBITO_NO_DISPONIBLE } },
      ),
      regimenesFiscales: await listarCatalogo(this.regimenModel, 'valor'),
      nivelesGobierno: await listarCatalogo(this.nivelGobiernoModel, 'valor'),
      ambitosPublicos: await listarCatalogo(this.ambitoPublicoModel, 'valor'),
      sectores: await listarCatalogo(this.sectorModel, 'valor'),
      lugaresUbicacion: await listarCatalogo(this.lugarModel, 'valor'),
    };
  }
}
