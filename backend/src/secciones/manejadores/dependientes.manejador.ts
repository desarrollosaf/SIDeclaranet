import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WhereOptions } from 'sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { Catalogos, listarCatalogo } from '../catalogos';
import { DependienteDto } from '../dto/dependientes.dto';
import {
  MENSAJE_RFC_FISICA,
  MENSAJE_RFC_MORAL,
  RFC_FISICA,
  RFC_MORAL,
} from '../dto/validadores';
import { RELACION_DEPENDIENTE_OTRO } from '../dto/dependientes.dto';
import {
  Entidad,
  Municipio,
  MotivoBaja,
  Respuesta,
} from '../modelos/catalogos.model';
import {
  PersonasAmbitoPublico,
  PersonasAmbitoSector,
  PersonasExtranjero,
  PersonasLugarDondeReside,
  PersonasNivelOrdenGobierno,
  PersonasRegimenFiscal,
  PersonasRelacionTransmisor,
  PersonasSector,
} from '../modelos/catalogos-personas.model';
import { DependienteEconomico } from '../modelos/dependientes.model';
import { Domicilio } from '../modelos/domicilio.model';
import { ExperienciaLaboralPersona } from '../modelos/pareja-empleo.model';
import {
  AMBITO_NINGUNO,
  AMBITO_PUBLICO,
  CIUDADANO_MEXICANO,
  columnasDomicilio,
  domiciliosDe,
  exigirEnCatalogo,
  ManejadorConHijos,
  registroDomicilio,
  RESPUESTA_NO,
  RESPUESTA_SI,
  sincronizarDomicilio,
  TIPO_MORPH,
  validarDomicilioMexico,
  SECTOR_OTRO,
  REGIMEN_MORAL,
} from './personas-comunes';

// Dependientes económicos: sección múltiple. El domicilio va en domicilios y el dato laboral en
// experiencias_laborales (una fila por dependiente), como en el sistema viejo.
@Injectable()
export class DependientesManejador extends ManejadorConHijos<DependienteEconomico> {
  readonly clave: SeccionClave = 'dependientes';
  protected readonly clase = DependienteDto;

  constructor(
    @InjectModel(DependienteEconomico, 'declaranet')
    protected readonly modelo: typeof DependienteEconomico,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(Domicilio, 'declaranet')
    private readonly domicilioModel: typeof Domicilio,
    @InjectModel(ExperienciaLaboralPersona, 'declaranet')
    private readonly laboralModel: typeof ExperienciaLaboralPersona,
    // Como el formulario viejo, el PDF y los registros guardados: relacion_transmisores.
    @InjectModel(PersonasRelacionTransmisor, 'declaranet')
    private readonly parentescoModel: typeof PersonasRelacionTransmisor,
    @InjectModel(PersonasExtranjero, 'declaranet')
    private readonly extranjeroModel: typeof PersonasExtranjero,
    @InjectModel(Respuesta, 'declaranet')
    private readonly respuestaModel: typeof Respuesta,
    @InjectModel(PersonasLugarDondeReside, 'declaranet')
    private readonly lugarModel: typeof PersonasLugarDondeReside,
    @InjectModel(Entidad, 'declaranet')
    private readonly entidadModel: typeof Entidad,
    @InjectModel(Municipio, 'declaranet')
    private readonly municipioModel: typeof Municipio,
    @InjectModel(PersonasAmbitoSector, 'declaranet')
    private readonly ambitoSectorModel: typeof PersonasAmbitoSector,
    @InjectModel(PersonasRegimenFiscal, 'declaranet')
    private readonly regimenModel: typeof PersonasRegimenFiscal,
    @InjectModel(PersonasSector, 'declaranet')
    private readonly sectorModel: typeof PersonasSector,
    @InjectModel(PersonasNivelOrdenGobierno, 'declaranet')
    private readonly nivelModel: typeof PersonasNivelOrdenGobierno,
    @InjectModel(PersonasAmbitoPublico, 'declaranet')
    private readonly ambitoPublicoModel: typeof PersonasAmbitoPublico,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object) {
    const d = dto as DependienteDto;
    await exigirEnCatalogo(
      this.parentescoModel,
      d.relacionTransmisorId,
      'El parentesco o relación no es válido',
    );
    await exigirEnCatalogo(
      this.extranjeroModel,
      d.lugarUbicacionId,
      'La ciudadanía no es válida',
    );
    await exigirEnCatalogo(
      this.respuestaModel,
      d.respuestaId,
      'La respuesta sobre el domicilio no es válida',
    );
    const vive = d.respuestaId === RESPUESTA_NO;
    if (vive) {
      await exigirEnCatalogo(
        this.lugarModel,
        d.lugarResidenciaId,
        'El lugar donde reside no es válido',
      );
    }
    await validarDomicilioMexico(d, this.entidadModel, this.municipioModel);
    await this.validarLaboral(d);
    return {
      nombre: d.nombre,
      primerApellido: d.primerApellido,
      segundoApellido: d.segundoApellido ?? null,
      fechaNacimiento: d.fechaNacimiento,
      rfc: d.rfc ?? null,
      relacionTransmisorId: d.relacionTransmisorId,
      relacionTransmisor:
        d.relacionTransmisorId === RELACION_DEPENDIENTE_OTRO
          ? (d.relacionTransmisor ?? null)
          : null,
      lugarUbicacionId: d.lugarUbicacionId,
      // La CURP solo se captura si es ciudadano mexicano.
      curp: d.lugarUbicacionId === CIUDADANO_MEXICANO ? (d.curp ?? null) : null,
      respuestaId: d.respuestaId,
      lugarResidenciaId: vive ? (d.lugarResidenciaId ?? null) : null,
      observaciones: d.observaciones ?? null,
    };
  }

  private async validarLaboral(d: DependienteDto): Promise<void> {
    await exigirEnCatalogo(
      this.ambitoSectorModel,
      d.ambitoSectorId,
      'El sector laboral no es válido',
    );
    if (d.ambitoSectorId === AMBITO_PUBLICO) {
      await exigirEnCatalogo(
        this.nivelModel,
        d.nivelOrdenGobiernoId,
        'El nivel / orden de gobierno no es válido',
      );
      await exigirEnCatalogo(
        this.ambitoPublicoModel,
        d.ambitoPublicoId,
        'El ámbito público no es válido',
      );
    } else if (d.ambitoSectorId !== AMBITO_NINGUNO) {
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
        d.proveedorGobiernoId,
        'La respuesta sobre proveedor o contratista no es válida',
      );
      // RFC del empleador: moral 12 caracteres (3 letras); física 10 a 13 (4 letras).
      if (d.empleadorRfc) {
        const moral = d.regimenFiscalId === REGIMEN_MORAL;
        const valido = moral
          ? RFC_MORAL.test(d.empleadorRfc)
          : RFC_FISICA.test(d.empleadorRfc);
        if (!valido) {
          throw new BadRequestException(
            moral ? MENSAJE_RFC_MORAL : MENSAJE_RFC_FISICA,
          );
        }
      }
    }
  }

  /** Columnas del dato laboral según la actividad; las que no aplican van vacías. */
  private columnasLaboral(d: DependienteDto): Record<string, unknown> {
    const vacias = {
      nivelOrdenGobiernoId: null,
      ambitoPublicoId: null,
      entePublico: null,
      areaAdscripcion: null,
      cargoComision: null,
      funcionPricipal: null,
      regimenFiscalId: null,
      nombreEmpresa: null,
      rfc: null,
      puesto: null,
      sectorId: null,
      sector: null,
      proveedorGobierno: null,
      salarioMensualNeto: null,
      fechaIngreso: null,
    };
    if (d.ambitoSectorId === AMBITO_NINGUNO) {
      return { ...vacias, ambitoSectorId: d.ambitoSectorId };
    }
    const comunes = {
      ambitoSectorId: d.ambitoSectorId,
      salarioMensualNeto: d.salarioMensualNeto ?? null,
      fechaIngreso: d.fechaIngreso ?? null,
    };
    if (d.ambitoSectorId === AMBITO_PUBLICO) {
      return {
        ...vacias,
        ...comunes,
        nivelOrdenGobiernoId: d.nivelOrdenGobiernoId ?? null,
        ambitoPublicoId: d.ambitoPublicoId ?? null,
        entePublico: d.entePublico ?? null,
        areaAdscripcion: d.areaAdscripcion ?? null,
        cargoComision: d.cargoComision ?? null,
        funcionPricipal: d.funcionPricipal ?? null,
      };
    }
    return {
      ...vacias,
      ...comunes,
      regimenFiscalId: d.regimenFiscalId ?? null,
      nombreEmpresa: d.nombreEmpresa ?? null,
      rfc: d.empleadorRfc ?? null,
      puesto: d.puesto ?? null,
      sectorId: d.sectorId ?? null,
      sector: d.sectorId === SECTOR_OTRO ? (d.sector ?? null) : null,
      // Se guarda 1 = sí, 2 = no, como la captura del sistema viejo.
      proveedorGobierno:
        d.proveedorGobiernoId == null
          ? null
          : d.proveedorGobiernoId === RESPUESTA_SI
            ? RESPUESTA_SI
            : RESPUESTA_NO,
    };
  }

  protected async guardarHijos(
    _declaracion: Declaracion,
    fila: DependienteEconomico,
    dto: object,
  ) {
    const d = dto as DependienteDto;
    await sincronizarDomicilio(
      this.domicilioModel,
      TIPO_MORPH.DEPENDIENTE,
      fila.id,
      columnasDomicilio(d),
    );
    const donde = {
      experienciableType: TIPO_MORPH.DEPENDIENTE,
      experienciableId: fila.id,
    };
    const laboral = await this.laboralModel.findOne({
      where: donde as WhereOptions,
    });
    const columnas = this.columnasLaboral(d);
    if (laboral) {
      await laboral.update({
        ...columnas,
        tipoOperacionId: laboral.enviado
          ? TIPO_OPERACION.MODIFICAR
          : laboral.tipoOperacionId,
      } as never);
    } else {
      await this.laboralModel.create({
        ...columnas,
        ...donde,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      } as never);
    }
  }

  /** Uno no enviado se borra con su domicilio y dato laboral; uno enviado pasa a BAJA con motivo. */
  override async baja(
    declaracion: Declaracion,
    registroId: number,
    body?: unknown,
  ): Promise<void> {
    const fila = await this.modelo.findOne({
      where: { ...this.vigentes(declaracion), id: registroId } as WhereOptions,
    });
    await super.baja(declaracion, registroId, body);
    if (!fila || fila.enviado) return;
    await this.domicilioModel.destroy({
      where: {
        domiciliableType: TIPO_MORPH.DEPENDIENTE,
        domiciliableId: fila.id,
      } as WhereOptions,
    });
    await this.laboralModel.destroy({
      where: {
        experienciableType: TIPO_MORPH.DEPENDIENTE,
        experienciableId: fila.id,
      } as WhereOptions,
    });
  }

  protected async camposHijos(
    _declaracion: Declaracion,
    filas: DependienteEconomico[],
  ) {
    const ids = filas.map((f) => f.id);
    const domicilios = await domiciliosDe(
      this.domicilioModel,
      TIPO_MORPH.DEPENDIENTE,
      ids,
    );
    const laborales = await this.laboralModel.findAll({
      where: {
        experienciableType: TIPO_MORPH.DEPENDIENTE,
        experienciableId: ids,
      } as WhereOptions,
      order: [['id', 'ASC']],
    });
    const salida = new Map<number, Record<string, unknown>>();
    for (const f of filas) {
      const l = laborales.find((x) => Number(x.experienciableId) === f.id);
      salida.set(f.id, {
        ...registroDomicilio(domicilios.get(f.id), tipoDomicilioDe(f)),
        ambitoSectorId: l?.ambitoSectorId ?? null,
        salarioMensualNeto: l?.salarioMensualNeto ?? null,
        fechaIngreso: l?.fechaIngreso ?? null,
        nivelOrdenGobiernoId: l?.nivelOrdenGobiernoId ?? null,
        ambitoPublicoId: l?.ambitoPublicoId ?? null,
        entePublico: l?.entePublico ?? null,
        areaAdscripcion: l?.areaAdscripcion ?? null,
        cargoComision: l?.cargoComision ?? null,
        funcionPricipal: l?.funcionPricipal ?? null,
        regimenFiscalId: l?.regimenFiscalId ?? null,
        nombreEmpresa: l?.nombreEmpresa ?? null,
        empleadorRfc: l?.rfc ?? null,
        puesto: l?.puesto ?? null,
        sectorId: l?.sectorId ?? null,
        sector: l?.sector ?? null,
        // Solo 1 es «sí»; el viejo guardó el «no» como 2 o como 0.
        proveedorGobiernoId:
          l?.proveedorGobierno == null
            ? null
            : Number(l.proveedorGobierno) === RESPUESTA_SI
              ? RESPUESTA_SI
              : RESPUESTA_NO,
      });
    }
    return salida;
  }

  protected registro(f: DependienteEconomico) {
    return {
      nombre: f.nombre,
      primerApellido: f.primerApellido,
      segundoApellido: f.segundoApellido,
      fechaNacimiento: f.fechaNacimiento,
      rfc: f.rfc,
      relacionTransmisorId: f.relacionTransmisorId,
      relacionTransmisor: f.relacionTransmisor,
      lugarUbicacionId: f.lugarUbicacionId,
      curp: f.curp,
      respuestaId: f.respuestaId,
      lugarResidenciaId: f.lugarResidenciaId,
      observaciones: f.observaciones,
      // Columnas de la lista.
      nombreCompleto: [f.nombre, f.primerApellido, f.segundoApellido]
        .filter(Boolean)
        .join(' '),
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      parentescos: await listarCatalogo(this.parentescoModel, 'valor'),
      ciudadanos: await listarCatalogo(this.extranjeroModel, 'valor'),
      respuestas: await listarCatalogo(this.respuestaModel, 'respuesta'),
      lugaresReside: await listarCatalogo(this.lugarModel, 'valor'),
      entidades: await listarCatalogo(this.entidadModel, 'entidad'),
      ambitosSectores: await listarCatalogo(this.ambitoSectorModel, 'valor'),
      regimenesFiscales: await listarCatalogo(this.regimenModel, 'valor'),
      sectores: await listarCatalogo(this.sectorModel, 'valor'),
      nivelesGobierno: await listarCatalogo(this.nivelModel, 'valor'),
      ambitosPublicos: await listarCatalogo(this.ambitoPublicoModel, 'valor'),
    };
  }
}

function tipoDomicilioDe(f: DependienteEconomico): number | null {
  if (f.respuestaId !== RESPUESTA_NO) return null;
  if (f.lugarResidenciaId === 1) return 1;
  if (f.lugarResidenciaId === 2) return 2;
  return null;
}
