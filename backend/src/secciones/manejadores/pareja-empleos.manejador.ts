import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import { EmpleoParejaDto } from '../dto/pareja.dto';
import { MotivoBaja, Respuesta } from '../modelos/catalogos.model';
import {
  PersonasAmbitoSector,
  PersonasRegimenFiscal,
  PersonasSector,
} from '../modelos/catalogos-personas.model';
import { ExperienciaLaboralPersona } from '../modelos/pareja-empleo.model';
import { ManejadorSubTabla } from './manejador-sub-tabla.base';
import {
  AMBITO_NINGUNO,
  AMBITO_PUBLICO,
  exigirEnCatalogo,
  REGIMEN_MORAL,
  SECTOR_OTRO,
  TIPO_MORPH,
} from './personas-comunes';

// Empleos (actividad laboral) de la pareja: lista anidada de la sección `pareja`.
// Mismo almacenamiento que el viejo: experiencias_laborales con experienciable 'App\DatosPareja'.
@Injectable()
export class ParejaEmpleosManejador extends ManejadorSubTabla<ExperienciaLaboralPersona> {
  readonly clave: SeccionClave = 'pareja';
  readonly sub = 'empleos';
  protected readonly clase = EmpleoParejaDto;
  // En experiencias_laborales la columna se llama motivo_baja_id (sin la "s").
  protected readonly columnaMotivoId = 'motivoBajaId';

  constructor(
    @InjectModel(ExperienciaLaboralPersona, 'declaranet')
    protected readonly modelo: typeof ExperienciaLaboralPersona,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(PersonasAmbitoSector, 'declaranet')
    private readonly ambitoModel: typeof PersonasAmbitoSector,
    @InjectModel(PersonasRegimenFiscal, 'declaranet')
    private readonly regimenModel: typeof PersonasRegimenFiscal,
    @InjectModel(PersonasSector, 'declaranet')
    private readonly sectorModel: typeof PersonasSector,
    @InjectModel(Respuesta, 'declaranet')
    private readonly respuestaModel: typeof Respuesta,
  ) {
    super();
  }

  protected filtro(_declaracion: Declaracion, padreId?: number) {
    if (padreId == null) {
      throw new BadRequestException('Falta el registro de la pareja');
    }
    return {
      experienciableId: padreId,
      experienciableType: TIPO_MORPH.PAREJA,
    };
  }

  protected async columnas(dto: object) {
    const d = dto as EmpleoParejaDto;
    // El viejo no guardaba la actividad "ninguno" (4) de la pareja.
    if (d.ambitoSectorId === AMBITO_NINGUNO) {
      throw new BadRequestException('La actividad laboral no es válida');
    }
    await exigirEnCatalogo(
      this.ambitoModel,
      d.ambitoSectorId,
      'La actividad laboral no es válida',
    );
    const publico = d.ambitoSectorId === AMBITO_PUBLICO;
    const comunes = {
      ambitoSectorId: d.ambitoSectorId,
      salarioMensualNeto: d.salarioMensualNeto ?? null,
      fechaIngreso: d.fechaIngreso ?? null,
    };
    if (publico) {
      return {
        ...comunes,
        entePublico: d.entePublico ?? null,
        areaAdscripcion: d.areaAdscripcion ?? null,
        cargoComision: d.cargoComision ?? null,
        funcionPricipal: d.funcionPricipal ?? null,
        regimenFiscalId: null,
        nombreEmpresa: null,
        puesto: null,
        rfc: null,
        sectorId: null,
        especifiqueOtroSector: null,
        respuestaProveedorId: null,
      };
    }
    await exigirEnCatalogo(
      this.regimenModel,
      d.regimenFiscalId,
      'El tipo de empleador no es válido',
    );
    await exigirEnCatalogo(
      this.sectorModel,
      d.sectorId,
      'El sector no es válido',
    );
    await exigirEnCatalogo(
      this.respuestaModel,
      d.respuestaProveedorId,
      'La respuesta sobre proveedor o contratista no es válida',
    );
    // RFC de persona moral: 12 caracteres (3 letras); de persona física, 10 a 13 (4 letras).
    if (d.rfc) {
      const moral = d.regimenFiscalId === REGIMEN_MORAL;
      const valido = moral
        ? /^[A-Z&Ñ]{3}\d{6}[A-Z0-9]{3}$/.test(d.rfc)
        : /^[A-Z&Ñ]{4}\d{6}[A-Z0-9]{0,3}$/.test(d.rfc);
      if (!valido) {
        throw new BadRequestException(
          moral
            ? 'El RFC de persona moral debe tener 12 caracteres'
            : 'El RFC de persona física debe tener 10 o 13 caracteres',
        );
      }
    }
    return {
      ...comunes,
      entePublico: null,
      areaAdscripcion: null,
      cargoComision: null,
      funcionPricipal: null,
      regimenFiscalId: d.regimenFiscalId ?? null,
      nombreEmpresa: d.nombreEmpresa ?? null,
      puesto: d.puesto ?? null,
      rfc: d.rfc ?? null,
      sectorId: d.sectorId ?? null,
      especifiqueOtroSector:
        d.sectorId === SECTOR_OTRO ? (d.especifiqueOtroSector ?? null) : null,
      respuestaProveedorId: d.respuestaProveedorId ?? null,
    };
  }

  protected registro(f: ExperienciaLaboralPersona) {
    const publico = f.ambitoSectorId === AMBITO_PUBLICO;
    return {
      ambitoSectorId: f.ambitoSectorId,
      regimenFiscalId: f.regimenFiscalId,
      nombreEmpresa: f.nombreEmpresa,
      puesto: f.puesto,
      rfc: f.rfc,
      fechaIngreso: f.fechaIngreso,
      sectorId: f.sectorId,
      especifiqueOtroSector: f.especifiqueOtroSector,
      salarioMensualNeto: f.salarioMensualNeto,
      respuestaProveedorId: f.respuestaProveedorId,
      entePublico: f.entePublico,
      areaAdscripcion: f.areaAdscripcion,
      cargoComision: f.cargoComision,
      funcionPricipal: f.funcionPricipal,
      // Columnas de la lista (como la tabla del viejo).
      nombre: publico ? f.entePublico : f.nombreEmpresa,
      cargo: publico ? f.cargoComision : f.puesto,
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      // La actividad "ninguno" no se ofrece para la pareja.
      ambitosSectores: await listarCatalogo(this.ambitoModel, 'valor', 'id', {
        id: { [Op.ne]: AMBITO_NINGUNO },
      }),
      regimenesFiscales: await listarCatalogo(this.regimenModel, 'valor'),
      sectores: await listarCatalogo(this.sectorModel, 'valor'),
      respuestas: await listarCatalogo(this.respuestaModel, 'respuesta'),
    };
  }
}
