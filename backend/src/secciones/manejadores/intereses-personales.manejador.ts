import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import {
  AMBITO_PUBLICO,
  InteresPersonalDto,
  PARENTESCO_NO_OFRECIDO,
  PARENTESCO_OTRO,
  RESPUESTA_NO,
} from '../dto/intereses-personales.dto';
import { esFechaFutura } from '../dto/intereses-b.comun';
import { ActividadLaboralInteres } from '../modelos/actividad-laboral-interes.model';
import {
  AmbitoPublicoIb,
  AmbitoSectorIb,
  NivelOrdenGobiernoIb,
  ParentescoRelacionIb,
} from '../modelos/catalogos-intereses-b.model';
import { MotivoBaja, Respuesta } from '../modelos/catalogos.model';
import { InteresPersonal } from '../modelos/intereses-personales.model';
import { MENSAJE_REGISTRO_NO_ENCONTRADO } from '../secciones.constantes';
import { validarDto } from '../validar-dto';
import { DatosSeccion } from './manejador-seccion';
import { exigirCatalogo } from './intereses-b.comun';
import { ManejadorTabla } from './manejador-tabla.base';

// Valor de experiencias_laborales.experienciable_type: la cadena PHP de la clase vieja.
export const EXPERIENCIABLE_INTERES = 'App\\InteresesPersonal';

// Intereses personales (múltiple): el familiar va en intereses_personals y su actividad laboral
// en experiencias_laborales (polimórfica), como lo guarda el sistema viejo. Ambas filas se
// crean, se modifican y se leen juntas; la baja es la del registro principal.
@Injectable()
export class InteresesPersonalesManejador extends ManejadorTabla<InteresPersonal> {
  readonly clave: SeccionClave = 'intereses-personales';
  protected readonly clase = InteresPersonalDto;

  constructor(
    @InjectModel(InteresPersonal, 'declaranet')
    protected readonly modelo: typeof InteresPersonal,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(ActividadLaboralInteres, 'declaranet')
    private readonly actividadModel: typeof ActividadLaboralInteres,
    @InjectModel(ParentescoRelacionIb, 'declaranet')
    private readonly parentescoModel: typeof ParentescoRelacionIb,
    @InjectModel(Respuesta, 'declaranet')
    private readonly respuestaModel: typeof Respuesta,
    @InjectModel(AmbitoSectorIb, 'declaranet')
    private readonly ambitoSectorModel: typeof AmbitoSectorIb,
    @InjectModel(NivelOrdenGobiernoIb, 'declaranet')
    private readonly nivelModel: typeof NivelOrdenGobiernoIb,
    @InjectModel(AmbitoPublicoIb, 'declaranet')
    private readonly ambitoPublicoModel: typeof AmbitoPublicoIb,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object) {
    const d = dto as InteresPersonalDto;
    if (esFechaFutura(d.fechaNacimiento)) {
      throw new BadRequestException(
        'La fecha de nacimiento no puede ser posterior a hoy',
      );
    }
    if (d.parentescoRelacionesId === PARENTESCO_NO_OFRECIDO) {
      throw new BadRequestException('El parentesco o relación no es válido');
    }
    await exigirCatalogo(
      this.parentescoModel,
      d.parentescoRelacionesId,
      'El parentesco o relación no es válido',
    );
    await exigirCatalogo(
      this.respuestaModel,
      d.respuestasId,
      'La respuesta no es válida',
    );
    return {
      nombre: d.nombre,
      primerApellido: d.primerApellido,
      segundoApellido: d.segundoApellido ?? null,
      fechaNacimiento: d.fechaNacimiento,
      rfc: d.rfc,
      parentescoRelacionesId: d.parentescoRelacionesId,
      otroEspecifique:
        d.parentescoRelacionesId === PARENTESCO_OTRO
          ? (d.otroEspecifique ?? null)
          : null,
      respuestasId: d.respuestasId,
      curp: d.respuestasId === RESPUESTA_NO ? (d.curp ?? null) : null,
      observaciones: d.observaciones ?? null,
    };
  }

  // Valida y arma la actividad laboral (solo ámbito público, único que ofrece el formulario).
  private async columnasActividad(
    d: InteresPersonalDto,
  ): Promise<Record<string, unknown>> {
    if (d.ambitoSectorId !== AMBITO_PUBLICO) {
      throw new BadRequestException('El ámbito / sector no es válido');
    }
    await exigirCatalogo(
      this.ambitoSectorModel,
      d.ambitoSectorId,
      'El ámbito / sector no es válido',
    );
    await exigirCatalogo(
      this.nivelModel,
      d.nivelOrdenGobiernoId,
      'El nivel / orden de gobierno no es válido',
    );
    await exigirCatalogo(
      this.ambitoPublicoModel,
      d.ambitoPublicoId,
      'El ámbito público no es válido',
    );
    if (esFechaFutura(d.fechaIngreso)) {
      throw new BadRequestException(
        'La fecha de ingreso no puede ser posterior a hoy',
      );
    }
    return {
      ambitoSectorId: d.ambitoSectorId,
      nivelOrdenGobiernoId: d.nivelOrdenGobiernoId,
      ambitoPublicoId: d.ambitoPublicoId,
      entePublico: d.entePublico,
      areaAdscripcion: d.areaAdscripcion,
      cargoComision: d.cargoComision,
      funcionPricipal: d.funcionPricipal,
      fechaIngreso: d.fechaIngreso,
    };
  }

  protected registro(f: InteresPersonal) {
    return {
      nombre: f.nombre,
      primerApellido: f.primerApellido,
      segundoApellido: f.segundoApellido,
      fechaNacimiento: f.fechaNacimiento,
      rfc: f.rfc,
      parentescoRelacionesId: f.parentescoRelacionesId,
      otroEspecifique: f.otroEspecifique,
      respuestasId: f.respuestasId,
      curp: f.curp,
      observaciones: f.observaciones,
      // Para la lista (nombre completo como el index viejo).
      nombreCompleto: [f.nombre, f.primerApellido, f.segundoApellido]
        .filter((p) => !!p)
        .join(' '),
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      parentescos: await listarCatalogo(
        this.parentescoModel,
        'valor',
        'nombre',
        { id: { [Op.ne]: PARENTESCO_NO_OFRECIDO } },
      ),
      respuestas: await listarCatalogo(this.respuestaModel, 'respuesta'),
      ambitosSector: await listarCatalogo(
        this.ambitoSectorModel,
        'valor',
        'id',
        { id: AMBITO_PUBLICO },
      ),
      nivelesGobierno: await listarCatalogo(this.nivelModel, 'valor'),
      ambitosPublicos: await listarCatalogo(this.ambitoPublicoModel, 'valor'),
    };
  }

  // GET: agrega a cada registro los campos de su actividad laboral.
  async obtener(declaracion: Declaracion): Promise<DatosSeccion> {
    const datos = await super.obtener(declaracion);
    const ids = datos.registros.map((r) => Number(r.id));
    const actividades = ids.length
      ? await this.actividadModel.findAll({
          where: {
            experienciableType: EXPERIENCIABLE_INTERES,
            experienciableId: { [Op.in]: ids },
          },
          order: [['id', 'ASC']],
        })
      : [];
    const porInteres = new Map<number, ActividadLaboralInteres>();
    for (const a of actividades) {
      const clave = Number(a.experienciableId);
      if (!porInteres.has(clave)) porInteres.set(clave, a);
    }
    datos.registros = datos.registros.map((r) => {
      const a = porInteres.get(Number(r.id));
      return {
        ...r,
        ambitoSectorId: a?.ambitoSectorId ?? null,
        nivelOrdenGobiernoId: a?.nivelOrdenGobiernoId ?? null,
        ambitoPublicoId: a?.ambitoPublicoId ?? null,
        entePublico: a?.entePublico ?? null,
        areaAdscripcion: a?.areaAdscripcion ?? null,
        cargoComision: a?.cargoComision ?? null,
        funcionPricipal: a?.funcionPricipal ?? null,
        fechaIngreso: a?.fechaIngreso ?? null,
      };
    });
    return datos;
  }

  async crear(declaracion: Declaracion, body: unknown): Promise<void> {
    const dto = await validarDto(InteresPersonalDto, body);
    const columnas = await this.columnas(dto);
    const actividad = await this.columnasActividad(dto);
    const fila = await this.modelo.create({
      ...columnas,
      ...this.filtro(declaracion),
      tipoOperacionId: TIPO_OPERACION.AGREGAR,
    } as never);
    await this.actividadModel.create({
      ...actividad,
      experienciableId: fila.id,
      experienciableType: EXPERIENCIABLE_INTERES,
      tipoOperacionId: TIPO_OPERACION.AGREGAR,
    } as never);
  }

  async actualizar(
    declaracion: Declaracion,
    registroId: number,
    body: unknown,
  ): Promise<void> {
    // Siempre dentro de la declaración: un id ajeno responde 404 (sin IDOR).
    const fila = await this.modelo.findOne({
      where: { ...this.vigentes(declaracion), id: registroId } as WhereOptions,
    });
    if (!fila) throw new NotFoundException(MENSAJE_REGISTRO_NO_ENCONTRADO);
    const dto = await validarDto(InteresPersonalDto, body);
    const columnas = await this.columnas(dto);
    const actividad = await this.columnasActividad(dto);
    await fila.update({
      ...columnas,
      tipoOperacionId: fila.enviado
        ? TIPO_OPERACION.MODIFICAR
        : fila.tipoOperacionId,
    } as never);
    const existente = await this.actividadModel.findOne({
      where: {
        experienciableType: EXPERIENCIABLE_INTERES,
        experienciableId: fila.id,
      } as WhereOptions,
      order: [['id', 'ASC']],
    });
    if (existente) {
      await existente.update({
        ...actividad,
        tipoOperacionId: existente.enviado
          ? TIPO_OPERACION.MODIFICAR
          : existente.tipoOperacionId,
      } as never);
    } else {
      await this.actividadModel.create({
        ...actividad,
        experienciableId: fila.id,
        experienciableType: EXPERIENCIABLE_INTERES,
        tipoOperacionId: TIPO_OPERACION.AGREGAR,
      } as never);
    }
  }
}
