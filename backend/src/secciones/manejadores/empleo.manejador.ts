import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, QueryTypes } from 'sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { ServidorPublico } from '../../database/models/servidor-publico.model';
import { TIPO_MOVIMIENTO, TIPO_OPERACION } from '../../declaracion/constantes';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import {
  AMBITO_PUBLICO,
  AMBITO_PUBLICO_EMPLEO,
  AREAS_ADSCRIPCION,
  ENTE_PUBLICO_EMPLEO,
  NIVEL_GOBIERNO_EMPLEO,
  RESPUESTA_NO,
  RESPUESTA_SI,
  TIPO_DATO_EMPLEO,
  TIPO_EXPERIENCIA_LABORAL,
} from '../constantes-patrimonial';
import { EmpleoDto } from '../dto/empleo.dto';
import { validarDto } from '../validar-dto';
import { Entidad, Municipio, Respuesta } from '../modelos/catalogos.model';
import {
  AmbitoPublico,
  NivelOrdenGobierno,
} from '../modelos/catalogos-patrimonial.model';
import { Domicilio } from '../modelos/domicilio.model';
import { DatoEmpleo } from '../modelos/empleo.model';
import { ExperienciaLaboral } from '../modelos/experiencia-laboral.model';
import { DatosSeccion } from './manejador-seccion';
import { exigirCatalogo } from './ayudas-patrimonial';
import { ManejadorTabla } from './manejador-tabla.base';

// Datos del empleo, cargo o comisión: única. Los datos del cargo actual (ente, nivel, área,
// cargo, honorarios, fecha) son de solo lectura: salen del padrón y de la declaración.
// El "otro empleo" (si responde SÍ) vive en experiencias_laborales (polimórfica del empleo)
// con su domicilio en domicilios (polimórfica de la experiencia), como el sistema viejo.
@Injectable()
export class EmpleoManejador extends ManejadorTabla<DatoEmpleo> {
  readonly clave: SeccionClave = 'empleo';
  protected readonly clase = EmpleoDto;

  constructor(
    @InjectModel(DatoEmpleo, 'declaranet')
    protected readonly modelo: typeof DatoEmpleo,
    @InjectModel(ExperienciaLaboral, 'declaranet')
    private readonly experienciaModel: typeof ExperienciaLaboral,
    @InjectModel(Domicilio, 'declaranet')
    private readonly domicilioModel: typeof Domicilio,
    @InjectModel(Entidad, 'declaranet')
    private readonly entidadModel: typeof Entidad,
    @InjectModel(Municipio, 'declaranet')
    private readonly municipioModel: typeof Municipio,
    @InjectModel(Respuesta, 'declaranet')
    private readonly respuestaModel: typeof Respuesta,
    @InjectModel(NivelOrdenGobierno, 'declaranet')
    private readonly nivelGobiernoModel: typeof NivelOrdenGobierno,
    @InjectModel(AmbitoPublico, 'declaranet')
    private readonly ambitoPublicoModel: typeof AmbitoPublico,
    @InjectModel(ServidorPublico)
    private readonly servidorModel: typeof ServidorPublico,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  /** El viejo guardaba NO en la inicial; en las demás la respuesta es obligatoria. */
  private respuesta(dto: EmpleoDto, declaracion: Declaracion): number {
    if (declaracion.tipoMovimientoId === TIPO_MOVIMIENTO.INICIAL) {
      return RESPUESTA_NO;
    }
    if (dto.respuestaId == null) {
      throw new BadRequestException('La respuesta es obligatoria');
    }
    return dto.respuestaId;
  }

  private async validarDomicilio(
    entidadId: number,
    municipioId: number,
  ): Promise<void> {
    await exigirCatalogo(
      this.entidadModel,
      entidadId,
      'La entidad federativa no es válida',
    );
    // El municipio debe pertenecer a la entidad elegida.
    await exigirCatalogo(
      this.municipioModel,
      municipioId,
      'El municipio o alcaldía no pertenece a la entidad federativa',
      { entidadId },
    );
  }

  private async validarOtroEmpleo(dto: EmpleoDto): Promise<void> {
    await exigirCatalogo(
      this.nivelGobiernoModel,
      dto.otroNivelGobiernoId,
      'El nivel / orden de gobierno no es válido',
    );
    await exigirCatalogo(
      this.ambitoPublicoModel,
      dto.otroAmbitoPublicoId,
      'El ámbito público no es válido',
    );
    await exigirCatalogo(
      this.respuestaModel,
      dto.otroHonorariosId,
      'La respuesta de honorarios no es válida',
    );
    await this.validarDomicilio(dto.otroEntidadId!, dto.otroMunicipioId!);
  }

  protected async columnas(dto: object, declaracion: Declaracion) {
    const d = dto as EmpleoDto;
    const respuestaId = this.respuesta(d, declaracion);
    await exigirCatalogo(
      this.respuestaModel,
      respuestaId,
      'La respuesta no es válida',
    );
    await this.validarDomicilio(d.entidadId, d.municipioId);
    return {
      funcionPrincipal: d.funcionPrincipal,
      telefonoOficina: d.telefonoOficina,
      extension: d.extension ?? null,
      calle: d.calle,
      numeroExterior: d.numeroExterior,
      numeroInteriorPiso: d.numeroInterior ?? null,
      entidadFederativaId: d.entidadId,
      municipioId: d.municipioId,
      coloniaLocalidad: d.colonia,
      codigoPostal: d.codigoPostal,
      respuestaId,
      aclaraciones: d.aclaraciones ?? null,
    };
  }

  protected registro(f: DatoEmpleo) {
    return {
      funcionPrincipal: f.funcionPrincipal,
      telefonoOficina: f.telefonoOficina,
      extension: f.extension,
      calle: f.calle,
      numeroExterior: f.numeroExterior,
      numeroInterior: f.numeroInteriorPiso,
      entidadId: f.entidadFederativaId,
      municipioId: f.municipioId,
      colonia: f.coloniaLocalidad,
      codigoPostal: f.codigoPostal,
      respuestaId: f.respuestaId,
      aclaraciones: f.aclaraciones,
    };
  }

  protected async catalogos(filas: DatoEmpleo[]): Promise<Catalogos> {
    const entidadId = filas[0]?.entidadFederativaId;
    return {
      entidades: await listarCatalogo(this.entidadModel, 'entidad'),
      municipios: entidadId
        ? await listarCatalogo(this.municipioModel, 'municipio', 'nombre', {
            entidadId,
          })
        : [],
      otroMunicipios: [],
      respuestas: await listarCatalogo(this.respuestaModel, 'respuesta'),
      nivelesGobierno: await listarCatalogo(this.nivelGobiernoModel, 'valor'),
      ambitosPublicos: await listarCatalogo(this.ambitoPublicoModel, 'valor'),
    };
  }

  // Datos de solo lectura del cargo: padrón de servidores y declaración.
  protected async fijos(
    declaracion: Declaracion,
  ): Promise<DatosSeccion['fijos']> {
    const servidor = await this.servidorModel.findByPk(
      declaracion.servidorPublicoId,
    );
    const [nivel, ambito, extra] = await Promise.all([
      this.nivelGobiernoModel.findByPk(NIVEL_GOBIERNO_EMPLEO),
      this.ambitoPublicoModel.findByPk(AMBITO_PUBLICO_EMPLEO),
      this.cargoYHonorarios(declaracion.servidorPublicoId),
    ]);
    const fecha = declaracion.fechaDeclaracion;
    return {
      nivelGobierno: nivel?.valor ?? null,
      ambitoPublico: ambito?.valor ?? null,
      entePublico: ENTE_PUBLICO_EMPLEO,
      areaAdscripcion: servidor
        ? (AREAS_ADSCRIPCION[Number(servidor.tipoDependencia)] ?? '')
        : '',
      empleoCargo: extra.cargo,
      honorarios: extra.honorarios,
      nivelEmpleo: declaracion.nivelCargo ?? null,
      fechaMovimiento: fecha ? fecha.split('-').reverse().join('-') : null,
    };
  }

  // servidores_publicos.cargo y .honorarios existen en el sistema viejo pero el modelo del padrón
  // no los declara: se leen con una consulta directa (supuesto: columnas `cargo` y `honorarios`).
  private async cargoYHonorarios(
    servidorId: number,
  ): Promise<{ cargo: string | null; honorarios: string | null }> {
    try {
      const filas = await this.servidorModel.sequelize!.query<{
        cargo: string | null;
        honorarios: number | boolean | string | null;
      }>(
        'SELECT cargo, honorarios FROM servidores_publicos WHERE id = :id LIMIT 1',
        { replacements: { id: servidorId }, type: QueryTypes.SELECT },
      );
      const f = filas[0];
      if (!f) return { cargo: null, honorarios: null };
      return {
        cargo: f.cargo ?? null,
        honorarios: Number(f.honorarios) === 1 ? 'SÍ' : 'NO',
      };
    } catch {
      return { cargo: null, honorarios: null };
    }
  }

  // ----- Otro empleo -----

  private vigentesExperiencia(empleoId: number) {
    return {
      experienciableId: empleoId,
      experienciableType: TIPO_DATO_EMPLEO,
      [Op.or]: [
        { tipoOperacionId: null },
        { tipoOperacionId: { [Op.ne]: TIPO_OPERACION.BAJA } },
      ],
    };
  }

  private whereDomicilio(experienciaId: number) {
    return {
      domiciliableId: experienciaId,
      domiciliableType: TIPO_EXPERIENCIA_LABORAL,
    };
  }

  async obtener(declaracion: Declaracion): Promise<DatosSeccion> {
    const datos = await super.obtener(declaracion);
    const base = datos.registros[0];
    if (!base) return datos;
    const exp = await this.experienciaModel.findOne({
      where: this.vigentesExperiencia(Number(base['id'])),
    });
    if (!exp) return datos;
    const dom = await this.domicilioModel.findOne({
      where: this.whereDomicilio(exp.id),
    });
    Object.assign(base, {
      otroNivelGobiernoId: exp.nivelOrdenGobiernoId,
      otroAmbitoPublicoId: exp.ambitoPublicoId,
      otroEntePublico: exp.entePublico,
      otroAreaAdscripcion: exp.areaAdscripcion,
      otroCargoComision: exp.cargoComision,
      otroHonorariosId: exp.respuestaHonorariosId,
      otroNivel: exp.nivel,
      otroFechaIngreso: exp.fechaIngreso,
      otroFuncionPrincipal: exp.funcionPricipal,
      otroTelefonoOficina: exp.telefonoOficina,
      otroExtension: exp.extension,
      otroCalle: dom?.calle ?? null,
      otroNumExt: dom?.numExt ?? null,
      otroNumInt: dom?.numInt ?? null,
      otroEntidadId: dom?.entidadId ?? null,
      otroMunicipioId: dom?.municipioId ?? null,
      otroColonia: dom?.colonia ?? null,
      otroCodigoPostal: dom?.codigoPostal ?? null,
    });
    if (dom?.entidadId) {
      datos.catalogos['otroMunicipios'] = await listarCatalogo(
        this.municipioModel,
        'municipio',
        'nombre',
        { entidadId: dom.entidadId },
      );
    }
    return datos;
  }

  async guardar(declaracion: Declaracion, body: unknown): Promise<void> {
    // Todo se valida antes de escribir, para no dejar el empleo a medias.
    const dto = await validarDto(EmpleoDto, body);
    const conOtro = this.respuesta(dto, declaracion) === RESPUESTA_SI;
    if (conOtro) await this.validarOtroEmpleo(dto);
    await super.guardar(declaracion, body);
    await this.sincronizarOtroEmpleo(declaracion, dto, conOtro);
  }

  private async sincronizarOtroEmpleo(
    declaracion: Declaracion,
    dto: EmpleoDto,
    conOtro: boolean,
  ): Promise<void> {
    const empleo = await this.modelo.findOne({
      where: this.vigentes(declaracion),
    });
    if (!empleo) return;
    const exp = await this.experienciaModel.findOne({
      where: this.vigentesExperiencia(empleo.id),
    });

    if (!conOtro) {
      if (!exp) return;
      if (exp.enviado) {
        await exp.update({ tipoOperacionId: TIPO_OPERACION.BAJA });
        return;
      }
      const dom = await this.domicilioModel.findOne({
        where: this.whereDomicilio(exp.id),
      });
      await dom?.destroy();
      await exp.destroy();
      return;
    }

    const valoresExp = {
      ambitoSectorId: AMBITO_PUBLICO,
      nivelOrdenGobiernoId: dto.otroNivelGobiernoId,
      ambitoPublicoId: dto.otroAmbitoPublicoId,
      entePublico: dto.otroEntePublico,
      areaAdscripcion: dto.otroAreaAdscripcion,
      cargoComision: dto.otroCargoComision,
      respuestaHonorariosId: dto.otroHonorariosId,
      nivel: dto.otroNivel ?? null,
      fechaIngreso: dto.otroFechaIngreso,
      funcionPricipal: dto.otroFuncionPrincipal,
      telefonoOficina: dto.otroTelefonoOficina,
      extension: dto.otroExtension,
    };
    const valoresDom = {
      calle: dto.otroCalle,
      numExt: dto.otroNumExt,
      numInt: dto.otroNumInt ?? null,
      entidadId: dto.otroEntidadId,
      municipioId: dto.otroMunicipioId,
      colonia: dto.otroColonia,
      codigoPostal: dto.otroCodigoPostal,
    };

    if (!exp) {
      const nueva = await this.experienciaModel.create({
        ...valoresExp,
        experienciableId: empleo.id,
        experienciableType: TIPO_DATO_EMPLEO,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      } as never);
      await this.domicilioModel.create({
        ...valoresDom,
        ...this.whereDomicilio(nueva.id),
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      } as never);
      return;
    }

    await exp.update({
      ...valoresExp,
      tipoOperacionId: exp.enviado
        ? TIPO_OPERACION.MODIFICAR
        : exp.tipoOperacionId,
    });
    const dom = await this.domicilioModel.findOne({
      where: this.whereDomicilio(exp.id),
    });
    if (dom) {
      await dom.update({
        ...valoresDom,
        tipoOperacionId: dom.enviado
          ? TIPO_OPERACION.MODIFICAR
          : dom.tipoOperacionId,
      });
    } else {
      await this.domicilioModel.create({
        ...valoresDom,
        ...this.whereDomicilio(exp.id),
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      } as never);
    }
  }

  /** El envío viejo exige el empleo y, en modificación, que ya tenga la respuesta. */
  async tieneDatos(declaracion: Declaracion): Promise<boolean> {
    const fila = await this.modelo.findOne({
      where: this.vigentes(declaracion),
    });
    if (!fila) return false;
    if (declaracion.tipoMovimientoId === TIPO_MOVIMIENTO.MODIFICACION) {
      return fila.respuestaId != null;
    }
    return true;
  }
}
