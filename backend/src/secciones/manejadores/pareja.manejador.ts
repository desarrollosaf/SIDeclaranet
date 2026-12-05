import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { Catalogos, listarCatalogo } from '../catalogos';
import { ParejaDto } from '../dto/pareja.dto';
import { Entidad, Municipio, Respuesta } from '../modelos/catalogos.model';
import {
  PersonasExtranjero,
  PersonasLugarDondeReside,
  PersonasRelacionConDeclarante,
} from '../modelos/catalogos-personas.model';
import { Domicilio } from '../modelos/domicilio.model';
import { DatosPareja } from '../modelos/pareja.model';
import { ExperienciaLaboralPersona } from '../modelos/pareja-empleo.model';
import {
  CIUDADANO_MEXICANO,
  columnasDomicilio,
  domiciliosDe,
  exigirEnCatalogo,
  ManejadorConHijos,
  registroDomicilio,
  RESPUESTA_NO,
  sincronizarDomicilio,
  TIPO_MORPH,
  validarDomicilioMexico,
} from './personas-comunes';

// Datos de la pareja del declarante: única por declaración, visible solo con situación personal
// 2/5/6 (lo decide el catálogo de secciones). Los empleos son la sublista `empleos`
// (ParejaEmpleosManejador). A diferencia del viejo, visitar la sección NO crea un registro vacío.
@Injectable()
export class ParejaManejador extends ManejadorConHijos<DatosPareja> {
  readonly clave: SeccionClave = 'pareja';
  protected readonly clase = ParejaDto;

  constructor(
    @InjectModel(DatosPareja, 'declaranet')
    protected readonly modelo: typeof DatosPareja,
    @InjectModel(Domicilio, 'declaranet')
    private readonly domicilioModel: typeof Domicilio,
    @InjectModel(ExperienciaLaboralPersona, 'declaranet')
    private readonly empleoModel: typeof ExperienciaLaboralPersona,
    @InjectModel(PersonasRelacionConDeclarante, 'declaranet')
    private readonly relacionModel: typeof PersonasRelacionConDeclarante,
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
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  /** El envío del viejo exige nombre y primer apellido: sin ellos la sección no cuenta como capturada. */
  override async tieneDatos(declaracion: Declaracion): Promise<boolean> {
    const lleno = { [Op.and]: [{ [Op.ne]: null }, { [Op.ne]: '' }] };
    return (
      (await this.modelo.count({
        where: {
          ...this.vigentes(declaracion),
          nombre: lleno,
          primerApellido: lleno,
        } as WhereOptions,
      })) > 0
    );
  }

  protected async columnas(dto: object) {
    const d = dto as ParejaDto;
    await exigirEnCatalogo(
      this.relacionModel,
      d.relacionId,
      'La relación con el declarante no es válida',
    );
    await exigirEnCatalogo(
      this.extranjeroModel,
      d.ciudadanoId,
      'La ciudadanía no es válida',
    );
    await exigirEnCatalogo(
      this.respuestaModel,
      d.respuestaDependienteId,
      'La respuesta sobre dependencia económica no es válida',
    );
    await exigirEnCatalogo(
      this.respuestaModel,
      d.respuestaDomicilioId,
      'La respuesta sobre el domicilio no es válida',
    );
    const vive = d.respuestaDomicilioId === RESPUESTA_NO;
    if (vive) {
      await exigirEnCatalogo(
        this.lugarModel,
        d.lugarResideId,
        'El lugar donde reside no es válido',
      );
    }
    await validarDomicilioMexico(d, this.entidadModel, this.municipioModel);
    return {
      nombre: d.nombre,
      primerApellido: d.primerApellido,
      segundoApellido: d.segundoApellido ?? null,
      fechaNacimiento: d.fechaNacimiento,
      rfcPareja: d.rfcPareja,
      relacionId: d.relacionId,
      ciudadanoId: d.ciudadanoId,
      // La CURP solo se captura si es ciudadano mexicano.
      curp: d.ciudadanoId === CIUDADANO_MEXICANO ? (d.curp ?? null) : null,
      respuestaDependienteId: d.respuestaDependienteId,
      respuestaDomicilioId: d.respuestaDomicilioId,
      // El lugar donde reside solo aplica si no habita con el declarante.
      lugarResideId: vive ? (d.lugarResideId ?? null) : null,
      observaciones: d.observaciones ?? null,
    };
  }

  protected registro(f: DatosPareja) {
    return {
      nombre: f.nombre,
      primerApellido: f.primerApellido,
      segundoApellido: f.segundoApellido,
      fechaNacimiento: f.fechaNacimiento,
      rfcPareja: f.rfcPareja,
      relacionId: f.relacionId,
      ciudadanoId: f.ciudadanoId,
      curp: f.curp,
      respuestaDependienteId: f.respuestaDependienteId,
      respuestaDomicilioId: f.respuestaDomicilioId,
      lugarResideId: f.lugarResideId,
      observaciones: f.observaciones,
    };
  }

  protected async camposHijos(_declaracion: Declaracion, filas: DatosPareja[]) {
    const domicilios = await domiciliosDe(
      this.domicilioModel,
      TIPO_MORPH.PAREJA,
      filas.map((f) => f.id),
    );
    const salida = new Map<number, Record<string, unknown>>();
    for (const f of filas) {
      const tipo = tipoDomicilioDe(f);
      salida.set(f.id, registroDomicilio(domicilios.get(f.id), tipo));
    }
    return salida;
  }

  protected async guardarHijos(
    _declaracion: Declaracion,
    fila: DatosPareja,
    dto: object,
  ) {
    await sincronizarDomicilio(
      this.domicilioModel,
      TIPO_MORPH.PAREJA,
      fila.id,
      columnasDomicilio(dto as ParejaDto),
    );
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      relaciones: await listarCatalogo(this.relacionModel, 'valor'),
      ciudadanos: await listarCatalogo(this.extranjeroModel, 'valor'),
      respuestas: await listarCatalogo(this.respuestaModel, 'respuesta'),
      lugaresReside: await listarCatalogo(this.lugarModel, 'valor'),
      entidades: await listarCatalogo(this.entidadModel, 'entidad'),
    };
  }

  /**
   * Da de baja la pareja de la declaración (y su domicilio y empleos). Lo debe llamar el guardado
   * de datos generales cuando la situación personal pasa a una sin pareja (el viejo la borraba).
   * Si ya se envió queda con tipo de operación BAJA; si no, se borra.
   */
  async darDeBaja(declaracion: Pick<Declaracion, 'id'>): Promise<void> {
    const parejas = await this.modelo.findAll({
      where: this.vigentes(declaracion as Declaracion),
    });
    for (const pareja of parejas) {
      const empleos = await this.empleoModel.findAll({
        where: {
          experienciableId: pareja.id,
          experienciableType: TIPO_MORPH.PAREJA,
        } as WhereOptions,
      });
      for (const empleo of empleos) {
        if (empleo.enviado) {
          await empleo.update({ tipoOperacionId: TIPO_OPERACION.BAJA });
        } else {
          await empleo.destroy();
        }
      }
      await sincronizarDomicilio(
        this.domicilioModel,
        TIPO_MORPH.PAREJA,
        pareja.id,
        null,
      );
      if (pareja.enviado) {
        await pareja.update({ tipoOperacionId: TIPO_OPERACION.BAJA });
      } else {
        await pareja.destroy();
      }
    }
  }
}

// Domicilio que aplica según lo guardado: México (1), extranjero (2) o ninguno.
function tipoDomicilioDe(f: DatosPareja): number | null {
  if (f.respuestaDomicilioId !== RESPUESTA_NO) return null;
  if (f.lugarResideId === 1) return 1;
  if (f.lugarResideId === 2) return 2;
  return null;
}
