import {
  BadRequestException,
  Inject,
  Injectable,
  Optional,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { createHash } from 'node:crypto';
import { Declaracion } from '../database/models/declaracion.model';
import { FiscalService } from '../fiscal/fiscal.service';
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
import { TurnosDeclaracionService } from '../declaracion/turnos-declaracion.service';
import {
  VersionDeclaracion,
  versionDeclaracion,
} from '../declaracion/version-declaracion';
import {
  DatosSeccion,
  ManejadorSeccion,
  ManejadorSubLista,
} from './manejadores/manejador-seccion';
import { DatosGeneralesDeclaracion } from './modelos/datos-generales-declaracion.model';
import { SeccionNinguno } from './modelos/seccion-ninguno.model';
import {
  MENSAJE_REGISTRO_NO_ENCONTRADO,
  MENSAJE_SECCION_NO_DISPONIBLE,
  MENSAJE_SECCION_NO_ENCONTRADA,
  SITUACIONES_CON_PAREJA,
} from './secciones.constantes';
import {
  MANEJADORES_SECCIONES,
  MANEJADORES_SUBLISTAS,
} from './secciones.tokens';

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

export interface DetalleSubLista extends DatosSeccion {
  clave: string;
  sub: string;
  editable: boolean;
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
    private readonly turnos: TurnosDeclaracionService,
    @Optional()
    @Inject(MANEJADORES_SUBLISTAS)
    private readonly sublistas: ManejadorSubLista[] = [],
    // La declaración fiscal tiene su propio módulo (fase 5): aporta el estado y la disponibilidad.
    @Optional() private readonly fiscal?: FiscalService,
  ) {}

  // Un alta repetida mientras la primera sigue en curso (doble clic) crea un solo registro.
  private altaUnica<T>(
    declaracionId: number,
    userId: number,
    destino: string,
    body: unknown,
    tarea: () => Promise<T>,
  ): Promise<T> {
    const huella = createHash('sha256')
      .update(JSON.stringify(body) ?? '')
      .digest('hex');
    // Con el usuario en la clave nadie recibe la respuesta de otro.
    return this.turnos.unaVez(
      `${declaracionId}:${userId}:${destino}:${huella}`,
      () => this.turnos.enTurno(declaracionId, tarea),
    );
  }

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
        const esFiscal =
          seccion.clave === 'declaracion-fiscal' && !!this.fiscal;
        let estado: EstadoSeccion = 'pendiente';
        if (visible && manejador) {
          if (await manejador.tieneDatos(declaracion)) estado = 'capturada';
          else if (conNinguno.has(seccion.clave)) estado = 'ninguno';
        } else if (
          visible &&
          esFiscal &&
          (await this.fiscal.capturada(declaracion.id))
        ) {
          // Pantalla propia (FiscalModule): sin manejador genérico.
          estado = 'capturada';
        }
        return {
          clave: seccion.clave,
          nombre: seccion.nombre,
          grupo: seccion.grupo,
          cardinalidad: seccion.cardinalidad,
          obligatoria: seccion.obligatoria,
          estado,
          visible,
          disponible: manejador !== undefined || esFiscal,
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
  guardar(
    declaracionId: number,
    userId: number,
    clave: string,
    body: unknown,
  ): Promise<DetalleSeccion> {
    return this.turnos.enTurno(declaracionId, async () => {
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
    });
  }

  /** Sección múltiple: alta de un registro (quita la marca "ninguno"). */
  crear(
    declaracionId: number,
    userId: number,
    clave: string,
    body: unknown,
  ): Promise<DetalleSeccion> {
    return this.altaUnica(declaracionId, userId, clave, body, async () => {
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
    });
  }

  actualizar(
    declaracionId: number,
    userId: number,
    clave: string,
    registroId: number,
    body: unknown,
  ): Promise<DetalleSeccion> {
    return this.turnos.enTurno(declaracionId, async () => {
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
    });
  }

  baja(
    declaracionId: number,
    userId: number,
    clave: string,
    registroId: number,
    body?: unknown,
  ): Promise<DetalleSeccion> {
    return this.turnos.enTurno(declaracionId, async () => {
      const { declaracion, seccion, manejador } = await this.editable(
        declaracionId,
        userId,
        clave,
      );
      if (seccion.cardinalidad !== 'multiple' || !manejador.baja) {
        throw new BadRequestException('La sección solo admite un registro');
      }
      await manejador.baja(declaracion, registroId, body);
      return this.armarDetalle(declaracion, clave);
    });
  }

  /** Marca "Ninguno" (se guarda): solo secciones múltiples y sin registros vigentes. */
  marcarNinguno(
    declaracionId: number,
    userId: number,
    clave: string,
  ): Promise<DetalleSeccion> {
    return this.turnos.enTurno(declaracionId, async () => {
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
    });
  }

  /** Quita la marca "Ninguno" de una sección múltiple (si no la tenía, no pasa nada). */
  quitarNinguno(
    declaracionId: number,
    userId: number,
    clave: string,
  ): Promise<DetalleSeccion> {
    return this.turnos.enTurno(declaracionId, async () => {
      const { declaracion, seccion } = await this.editable(
        declaracionId,
        userId,
        clave,
      );
      if (seccion.cardinalidad !== 'multiple') {
        throw new BadRequestException(
          'Solo las secciones múltiples admiten "ninguno"',
        );
      }
      await this.ningunoModel.destroy({
        where: { declaracionId: declaracion.id, seccion: clave },
      });
      return this.armarDetalle(declaracion, clave);
    });
  }

  // ----- Listas anidadas (.../:clave/:registroId/:sub) ------------------------------

  // Resuelve la sección (única o múltiple: `pareja` es única y tiene la sublista `empleos`), el
  // padre dentro de la declaración (404 si no) y el manejador de la sublista.
  private async resolverSub(
    declaracion: Declaracion,
    clave: string,
    registroId: number,
    sub: string,
  ) {
    const { manejador } = await this.resolver(declaracion, clave);
    const manejadorSub = this.sublistas.find(
      (m) => m.clave === clave && m.sub === sub,
    );
    if (
      !manejadorSub ||
      !manejador.existeRegistro ||
      !(await manejador.existeRegistro(declaracion, registroId))
    ) {
      throw new NotFoundException(MENSAJE_REGISTRO_NO_ENCONTRADO);
    }
    return manejadorSub;
  }

  /** Registros y catálogos de una sublista del registro `registroId`. */
  async detalleSub(
    declaracionId: number,
    userId: number,
    clave: string,
    registroId: number,
    sub: string,
  ): Promise<DetalleSubLista> {
    const declaracion = await this.acceso.obtenerPropia(declaracionId, userId);
    return this.armarSub(declaracion, clave, registroId, sub);
  }

  private async armarSub(
    declaracion: Declaracion,
    clave: string,
    registroId: number,
    sub: string,
  ): Promise<DetalleSubLista> {
    const manejador = await this.resolverSub(
      declaracion,
      clave,
      registroId,
      sub,
    );
    const datos = await manejador.obtenerSub(declaracion, registroId);
    return { clave, sub, editable: !estaEnviada(declaracion), ...datos };
  }

  crearSub(
    declaracionId: number,
    userId: number,
    clave: string,
    registroId: number,
    sub: string,
    body: unknown,
  ): Promise<DetalleSubLista> {
    return this.altaUnica(
      declaracionId,
      userId,
      `${clave}/${registroId}/${sub}`,
      body,
      async () => {
        const declaracion = await this.acceso.obtenerEditable(
          declaracionId,
          userId,
        );
        const manejador = await this.resolverSub(
          declaracion,
          clave,
          registroId,
          sub,
        );
        await manejador.crearSub(declaracion, registroId, body);
        return this.armarSub(declaracion, clave, registroId, sub);
      },
    );
  }

  actualizarSub(
    declaracionId: number,
    userId: number,
    clave: string,
    registroId: number,
    sub: string,
    subId: number,
    body: unknown,
  ): Promise<DetalleSubLista> {
    return this.turnos.enTurno(declaracionId, async () => {
      const declaracion = await this.acceso.obtenerEditable(
        declaracionId,
        userId,
      );
      const manejador = await this.resolverSub(
        declaracion,
        clave,
        registroId,
        sub,
      );
      await manejador.actualizarSub(declaracion, registroId, subId, body);
      return this.armarSub(declaracion, clave, registroId, sub);
    });
  }

  bajaSub(
    declaracionId: number,
    userId: number,
    clave: string,
    registroId: number,
    sub: string,
    subId: number,
    body?: unknown,
  ): Promise<DetalleSubLista> {
    return this.turnos.enTurno(declaracionId, async () => {
      const declaracion = await this.acceso.obtenerEditable(
        declaracionId,
        userId,
      );
      const manejador = await this.resolverSub(
        declaracion,
        clave,
        registroId,
        sub,
      );
      await manejador.bajaSub(declaracion, registroId, subId, body);
      return this.armarSub(declaracion, clave, registroId, sub);
    });
  }
}
