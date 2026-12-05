import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../database/models/declaracion.model';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import { TIPO_MOVIMIENTO } from '../declaracion/constantes';
import {
  DeclaracionAccesoService,
  estaEnviada,
} from '../declaracion/declaracion-acceso.service';
import {
  buscarSeccion,
  Seccion,
  SECCIONES,
} from '../declaracion/secciones.catalogo';
import {
  VersionDeclaracion,
  versionDeclaracion,
} from '../declaracion/version-declaracion';
import {
  DatosSeccion,
  ManejadorSeccion,
} from './manejadores/manejador-seccion';
import { DatosGeneralesDeclaracion } from './modelos/datos-generales-declaracion.model';
import { SeccionNinguno } from './modelos/seccion-ninguno.model';
import {
  MENSAJE_SECCION_NO_DISPONIBLE,
  MENSAJE_SECCION_NO_ENCONTRADA,
  SITUACIONES_CON_PAREJA,
} from './secciones.constantes';
import { MANEJADORES_SECCIONES } from './secciones.tokens';

export type EstadoSeccion = 'pendiente' | 'capturada' | 'ninguno';

export interface SeccionMenu {
  clave: string;
  nombre: string;
  grupo: Seccion['grupo'];
  cardinalidad: Seccion['cardinalidad'];
  obligatoria: boolean;
  estado: EstadoSeccion;
  visible: boolean;
  disponible: boolean;
}

export interface DetalleSeccion extends DatosSeccion {
  clave: string;
  editable: boolean;
  ninguno: boolean;
}

// Datos de la declaración que deciden qué secciones se ven.
export interface ContextoVisibilidad {
  tipoMovimientoId: number | null;
  version: VersionDeclaracion;
  situacionPersonalId: number | null;
}

/** Regla de visibilidad de una sección para una declaración (menú y lectura/escritura). */
export function esVisible(seccion: Seccion, ctx: ContextoVisibilidad): boolean {
  const tipo = ctx.tipoMovimientoId;
  // La declaración de intereses (tipo 5) no lleva el grupo patrimonial.
  if (tipo === TIPO_MOVIMIENTO.INTERESES && seccion.grupo === 'patrimonial') {
    return false;
  }
  if (seccion.soloCompleta && ctx.version === 'reducida') return false;
  if (tipo != null && seccion.excluirEnTipos.includes(tipo)) return false;
  // Los datos de la pareja solo aplican si la situación personal implica pareja.
  if (seccion.clave === 'pareja') {
    return (
      ctx.situacionPersonalId != null &&
      SITUACIONES_CON_PAREJA.includes(ctx.situacionPersonalId)
    );
  }
  return true;
}

@Injectable()
export class SeccionesService {
  constructor(
    private readonly acceso: DeclaracionAccesoService,
    @Inject(MANEJADORES_SECCIONES)
    private readonly manejadores: ManejadorSeccion[],
    @InjectModel(ServidorPublico)
    private readonly servidorModel: typeof ServidorPublico,
    @InjectModel(DatosGeneralesDeclaracion, 'declaranet')
    private readonly datosModel: typeof DatosGeneralesDeclaracion,
    @InjectModel(SeccionNinguno, 'declaranet')
    private readonly ningunoModel: typeof SeccionNinguno,
  ) {}

  private manejador(clave: string): ManejadorSeccion | undefined {
    return this.manejadores.find((m) => m.clave === clave);
  }

  private async contexto(
    declaracion: Declaracion,
  ): Promise<ContextoVisibilidad> {
    // Nivel de la declaración y, si no tiene, el del padrón.
    let nivel = declaracion.nivelCargo;
    if (nivel == null) {
      const servidor = await this.servidorModel.findByPk(
        declaracion.servidorPublicoId,
        { attributes: ['id', 'nivelCargo'] },
      );
      nivel = servidor?.nivelCargo ?? null;
    }
    const datos = await this.datosModel.findByPk(declaracion.id, {
      attributes: ['id', 'situacionPersonalId'],
    });
    return {
      tipoMovimientoId: declaracion.tipoMovimientoId,
      version: versionDeclaracion(nivel),
      situacionPersonalId: datos?.situacionPersonalId ?? null,
    };
  }

  /** Secciones con estado y visibilidad, en el orden del catálogo. */
  async menu(declaracionId: number, userId: number): Promise<SeccionMenu[]> {
    const declaracion = await this.acceso.obtenerPropia(declaracionId, userId);
    const ctx = await this.contexto(declaracion);
    const marcas = await this.ningunoModel.findAll({
      where: { declaracionId: declaracion.id },
      attributes: ['seccion'],
    });
    const conNinguno = new Set(marcas.map((m) => m.seccion));

    return Promise.all(
      SECCIONES.map(async (seccion) => {
        const manejador = this.manejador(seccion.clave);
        const visible = esVisible(seccion, ctx);
        let estado: EstadoSeccion = 'pendiente';
        // declaracion-fiscal queda 'pendiente' hasta que la fase 5 aporte
        // FiscalService.capturada(declaracionId).
        if (visible && manejador) {
          if (await manejador.tieneDatos(declaracion)) estado = 'capturada';
          else if (conNinguno.has(seccion.clave)) estado = 'ninguno';
        }
        return {
          clave: seccion.clave,
          nombre: seccion.nombre,
          grupo: seccion.grupo,
          cardinalidad: seccion.cardinalidad,
          obligatoria: seccion.obligatoria,
          estado,
          visible,
          disponible: manejador !== undefined,
        };
      }),
    );
  }

  /** Registros y catálogos de una sección (404 si no existe o no es visible). */
  async detalle(
    declaracionId: number,
    userId: number,
    clave: string,
  ): Promise<DetalleSeccion> {
    const declaracion = await this.acceso.obtenerPropia(declaracionId, userId);
    return this.armarDetalle(declaracion, clave);
  }

  private async armarDetalle(
    declaracion: Declaracion,
    clave: string,
  ): Promise<DetalleSeccion> {
    const { manejador } = await this.resolver(declaracion, clave);
    const datos = await manejador.obtener(declaracion);
    const ninguno =
      (await this.ningunoModel.count({
        where: { declaracionId: declaracion.id, seccion: clave },
      })) > 0;
    return {
      clave,
      editable: !estaEnviada(declaracion),
      ninguno: ninguno && datos.registros.length === 0,
      ...datos,
    };
  }

  /** Sección y manejador de la clave, o 404 si no existe, no es visible o aún no está disponible. */
  private async resolver(declaracion: Declaracion, clave: string) {
    const seccion = buscarSeccion(clave);
    if (!seccion || !esVisible(seccion, await this.contexto(declaracion))) {
      throw new NotFoundException(MENSAJE_SECCION_NO_ENCONTRADA);
    }
    const manejador = this.manejador(clave);
    if (!manejador) throw new NotFoundException(MENSAJE_SECCION_NO_DISPONIBLE);
    return { seccion, manejador };
  }

  // Todas las escrituras exigen declaración propia y no enviada (409).
  private async editable(declaracionId: number, userId: number, clave: string) {
    const declaracion = await this.acceso.obtenerEditable(
      declaracionId,
      userId,
    );
    return { declaracion, ...(await this.resolver(declaracion, clave)) };
  }

  /** Sección única: guarda (crea o actualiza). */
  async guardar(
    declaracionId: number,
    userId: number,
    clave: string,
    body: unknown,
  ): Promise<DetalleSeccion> {
    const { declaracion, seccion, manejador } = await this.editable(
      declaracionId,
      userId,
      clave,
    );
    if (seccion.cardinalidad !== 'unico' || !manejador.guardar) {
      throw new BadRequestException('La sección admite varios registros');
    }
    await manejador.guardar(declaracion, body);
    return this.armarDetalle(declaracion, clave);
  }

  /** Sección múltiple: alta de un registro (quita la marca "ninguno"). */
  async crear(
    declaracionId: number,
    userId: number,
    clave: string,
    body: unknown,
  ): Promise<DetalleSeccion> {
    const { declaracion, seccion, manejador } = await this.editable(
      declaracionId,
      userId,
      clave,
    );
    if (seccion.cardinalidad !== 'multiple' || !manejador.crear) {
      throw new BadRequestException('La sección solo admite un registro');
    }
    await manejador.crear(declaracion, body);
    await this.ningunoModel.destroy({
      where: { declaracionId: declaracion.id, seccion: clave },
    });
    return this.armarDetalle(declaracion, clave);
  }

  async actualizar(
    declaracionId: number,
    userId: number,
    clave: string,
    registroId: number,
    body: unknown,
  ): Promise<DetalleSeccion> {
    const { declaracion, seccion, manejador } = await this.editable(
      declaracionId,
      userId,
      clave,
    );
    if (seccion.cardinalidad !== 'multiple' || !manejador.actualizar) {
      throw new BadRequestException('La sección solo admite un registro');
    }
    await manejador.actualizar(declaracion, registroId, body);
    return this.armarDetalle(declaracion, clave);
  }

  async baja(
    declaracionId: number,
    userId: number,
    clave: string,
    registroId: number,
  ): Promise<DetalleSeccion> {
    const { declaracion, seccion, manejador } = await this.editable(
      declaracionId,
      userId,
      clave,
    );
    if (seccion.cardinalidad !== 'multiple' || !manejador.baja) {
      throw new BadRequestException('La sección solo admite un registro');
    }
    await manejador.baja(declaracion, registroId);
    return this.armarDetalle(declaracion, clave);
  }

  /** Marca "Ninguno" (se guarda): solo secciones múltiples y sin registros vigentes. */
  async marcarNinguno(
    declaracionId: number,
    userId: number,
    clave: string,
  ): Promise<DetalleSeccion> {
    const { declaracion, seccion, manejador } = await this.editable(
      declaracionId,
      userId,
      clave,
    );
    if (seccion.cardinalidad !== 'multiple') {
      throw new BadRequestException(
        'Solo las secciones múltiples admiten "ninguno"',
      );
    }
    if (await manejador.tieneDatos(declaracion)) {
      throw new UnprocessableEntityException(
        'La sección ya tiene registros: no puede marcarse como "ninguno"',
      );
    }
    await this.ningunoModel.findOrCreate({
      where: { declaracionId: declaracion.id, seccion: clave },
    });
    return this.armarDetalle(declaracion, clave);
  }
}
