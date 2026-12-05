import {
  ConflictException,
  Injectable,
  Logger,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { QueryTypes, Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { hoyMexico } from '../common/fechas';
import {
  ESTATUS,
  TIPO_MOVIMIENTO,
  TIPO_OPERACION,
} from '../declaracion/constantes';
import {
  DeclaracionAccesoService,
  estaEnviada,
  MENSAJE_DECLARACION_ENVIADA,
} from '../declaracion/declaracion-acceso.service';
import {
  buscarSeccion,
  SECCIONES,
  SeccionClave,
} from '../declaracion/secciones.catalogo';
import { versionDeclaracion } from '../declaracion/version-declaracion';
import { Declaracion } from '../database/models/declaracion.model';
import { ServidorPublico } from '../database/models/servidor-publico.model';
import { horaMexico } from './envio.fechas';
import {
  TABLAS_ENVIO,
  TablaEnvio,
  TIPO_POLIMORFICO_DECLARACION,
  TIPO_POLIMORFICO_PAREJA,
} from './envio.tablas';

export const MENSAJE_FALTAN_SECCIONES = 'Faltan secciones por registrar';
export const MENSAJE_ENVIO_EXITOSO =
  'La declaración ha sido enviada satisfactoriamente';

// declaraciones.situacion_personal_id que exigen datos de la pareja: casado(a),
// concubinato y sociedad de convivencia.
export const SITUACIONES_CON_PAREJA: readonly number[] = [2, 5, 6];

// Fecha límite (YYYY-MM-DD) antes de la cual no se puede enviar una modificación (igual que el
// sistema viejo, que tenía la fecha fija en código). Vacía = sin límite. La comparte el PDF.
export const VARIABLE_FECHA_LIMITE_MODIFICACION = 'FECHA_LIMITE_MODIFICACION';

/** Mensaje del 422 cuando la modificación se intenta enviar antes de la fecha límite. */
export function mensajeAntesDeFechaLimite(fecha: string): string {
  return `Podrá enviar su declaración de modificación a partir del ${fecha}`;
}

export interface FaltanteEnvio {
  clave: string;
  nombre: string;
}

export interface EstadoEnvio {
  enviada: boolean;
  fechaEnvio: string | null;
  horaEnvio: string | null;
  faltantes: FaltanteEnvio[];
  /** Solo modificaciones antes de la fecha límite: desde cuándo se podrá enviar. */
  disponibleDesde: string | null;
}

export interface RespuestaEnvio {
  mensaje: string;
  fechaEnvio: string;
  horaEnvio: string;
}

type Fila = Record<string, unknown>;

const tieneTexto = (valor: unknown): boolean =>
  typeof valor === 'string' && valor.trim() !== '';

@Injectable()
export class EnvioService {
  private readonly logger = new Logger(EnvioService.name);

  constructor(
    @InjectConnection('declaranet') private readonly sequelize: Sequelize,
    @InjectModel(ServidorPublico)
    private readonly servidorModel: typeof ServidorPublico,
    private readonly acceso: DeclaracionAccesoService,
  ) {}

  /** Estado de envío y secciones que faltan (vacío si ya se envió). */
  async estado(declaracionId: number, userId: number): Promise<EstadoEnvio> {
    const declaracion = await this.acceso.obtenerPropia(declaracionId, userId);
    if (estaEnviada(declaracion)) {
      return {
        enviada: true,
        fechaEnvio: declaracion.fechaEnvio ?? null,
        horaEnvio: declaracion.horaEnvio ?? null,
        faltantes: [],
        disponibleDesde: null,
      };
    }
    return {
      enviada: false,
      fechaEnvio: null,
      horaEnvio: null,
      faltantes: await this.faltantes(declaracion),
      disponibleDesde: this.disponibleDesde(declaracion.tipoMovimientoId),
    };
  }

  /** Valida las secciones en servidor y envía; 422 si falta alguna, 409 si ya se envió. */
  async enviar(declaracionId: number, userId: number): Promise<RespuestaEnvio> {
    const declaracion = await this.acceso.obtenerEditable(
      declaracionId,
      userId,
    );
    const disponibleDesde = this.disponibleDesde(declaracion.tipoMovimientoId);
    if (disponibleDesde) {
      throw new UnprocessableEntityException({
        message: mensajeAntesDeFechaLimite(disponibleDesde),
        faltantes: [],
        disponibleDesde,
      });
    }
    const faltantes = await this.faltantes(declaracion);
    if (faltantes.length > 0) {
      throw new UnprocessableEntityException({
        message: MENSAJE_FALTAN_SECCIONES,
        faltantes,
      });
    }

    const esIntereses =
      declaracion.tipoMovimientoId === TIPO_MOVIMIENTO.INTERESES;
    const fechaEnvio = hoyMexico();
    const horaEnvio = horaMexico();

    const transaccion = await this.sequelize.transaction();
    try {
      // Las tablas son MyISAM: la transacción no protege, el candado es el UPDATE condicionado.
      const afectadas = await this.sequelize.query(
        `UPDATE declaraciones
            SET estatus_declaracion_id = :enviada, fecha_envio = :fecha,
                hora_envio = :hora, updated_at = NOW()
          WHERE id = :id AND fecha_envio IS NULL
            AND (estatus_declaracion_id IS NULL OR estatus_declaracion_id <> :enviada)
            AND deleted_at IS NULL`,
        {
          replacements: {
            enviada: ESTATUS.ENVIADA,
            fecha: fechaEnvio,
            hora: horaEnvio,
            id: declaracion.id,
          },
          type: QueryTypes.BULKUPDATE,
          transaction: transaccion,
        },
      );
      if (afectadas !== 1) {
        throw new ConflictException(MENSAJE_DECLARACION_ENVIADA);
      }

      const tablas = TABLAS_ENVIO.filter(
        (tabla) => !esIntereses || tabla.grupo === 'intereses',
      );
      for (const tabla of tablas) {
        await this.marcarEnviados(tabla, declaracion.id, transaccion);
      }
      await transaccion.commit();
    } catch (error) {
      await transaccion.rollback();
      if (!(error instanceof ConflictException)) {
        this.logger.error(
          `Falló el envío de la declaración ${declaracion.id}`,
          error instanceof Error ? error.stack : undefined,
        );
      }
      throw error;
    }

    return { mensaje: MENSAJE_ENVIO_EXITOSO, fechaEnvio, horaEnvio };
  }

  /** Secciones obligatorias sin registrar, en el orden del catálogo. */
  async faltantes(declaracion: Declaracion): Promise<FaltanteEnvio[]> {
    // El de intereses no tiene secciones obligatorias (igual que el sistema viejo).
    if (declaracion.tipoMovimientoId === TIPO_MOVIMIENTO.INTERESES) return [];

    const claves = new Set<SeccionClave>();
    const id = declaracion.id;

    const [general] = await this.consultar(
      'SELECT situacion_personal_id FROM declaraciones WHERE id = :id',
      { id },
    );
    const situacion = (general?.['situacion_personal_id'] ?? null) as
      number | null;
    if (situacion == null) claves.add('datos-generales');

    if (await this.requierePareja(declaracion, situacion)) {
      const parejas = await this.consultar(
        `SELECT id FROM datos_parejas
          WHERE declaracion_id = :id AND deleted_at IS NULL
            AND TRIM(COALESCE(nombre, '')) <> ''
            AND TRIM(COALESCE(primer_apellido, '')) <> ''
          LIMIT 1`,
        { id },
      );
      if (parejas.length === 0) claves.add('pareja');
    }

    const domicilio = await this.consultar(
      `SELECT id FROM domicilios
        WHERE domiciliable_type = :tipo AND domiciliable_id = :id LIMIT 1`,
      { tipo: TIPO_POLIMORFICO_DECLARACION, id },
    );
    if (domicilio.length === 0) claves.add('domicilio');

    const empleo = await this.consultar(
      'SELECT respuesta_id FROM dato_empleo_declarantes WHERE declaracion_id = :id LIMIT 1',
      { id },
    );
    if (empleo.length === 0) {
      claves.add('empleo');
    } else if (
      declaracion.tipoMovimientoId === TIPO_MOVIMIENTO.MODIFICACION &&
      empleo[0]['respuesta_id'] == null
    ) {
      claves.add('empleo');
    }

    const ingresos = await this.consultar(
      'SELECT id FROM ingresos_netos WHERE declaracion_id = :id LIMIT 1',
      { id },
    );
    if (ingresos.length === 0) claves.add('ingresos');

    const fiscal = await this.consultar(
      `SELECT requiere_cargar_evidencia, ruta FROM documento_sats
        WHERE declaracion_id = :id LIMIT 1`,
      { id },
    );
    if (fiscal.length === 0) {
      claves.add('declaracion-fiscal');
    } else if (
      Number(fiscal[0]['requiere_cargar_evidencia']) === 1 &&
      !tieneTexto(fiscal[0]['ruta'])
    ) {
      claves.add('declaracion-fiscal');
    }

    return SECCIONES.filter((seccion) => claves.has(seccion.clave)).map(
      ({ clave }) => ({ clave, nombre: buscarSeccion(clave)?.nombre ?? clave }),
    );
  }

  private async requierePareja(
    declaracion: Declaracion,
    situacion: number | null,
  ): Promise<boolean> {
    if (situacion == null || !SITUACIONES_CON_PAREJA.includes(situacion)) {
      return false;
    }
    let nivel = declaracion.nivelCargo;
    if (nivel == null) {
      const servidor = await this.servidorModel.findByPk(
        declaracion.servidorPublicoId,
        { attributes: ['id', 'nivelCargo'] },
      );
      nivel = servidor?.nivelCargo ?? null;
    }
    return versionDeclaracion(nivel) === 'completa';
  }

  /** Fecha límite si es una modificación y hoy todavía es anterior; null si ya se puede enviar. */
  private disponibleDesde(tipoMovimientoId: number | null): string | null {
    if (tipoMovimientoId !== TIPO_MOVIMIENTO.MODIFICACION) return null;
    const limite = (
      process.env[VARIABLE_FECHA_LIMITE_MODIFICACION] ?? ''
    ).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(limite)) return null;
    return hoyMexico() < limite ? limite : null;
  }

  /** MarcarEnviados del sistema viejo: lo ya enviado pasa a «sin cambios» y lo demás a enviado. */
  private async marcarEnviados(
    tabla: TablaEnvio,
    declaracionId: number,
    transaction: Transaction,
  ): Promise<void> {
    const { condicion, replacements } = this.condicionLiga(
      tabla,
      declaracionId,
    );
    const vigente = tabla.soft ? ' AND deleted_at IS NULL' : '';
    const filtro = `${condicion}${vigente}`;
    await this.sequelize.query(
      `UPDATE ${tabla.tabla} SET tipo_operacion_id = :sinCambios
        WHERE ${filtro} AND enviado = 1 AND tipo_operacion_id = :agregar`,
      {
        replacements: {
          ...replacements,
          sinCambios: TIPO_OPERACION.SIN_CAMBIOS,
          agregar: TIPO_OPERACION.AGREGAR,
        },
        type: QueryTypes.BULKUPDATE,
        transaction,
      },
    );
    await this.sequelize.query(
      `UPDATE ${tabla.tabla} SET enviado = 1 WHERE ${filtro}`,
      { replacements, type: QueryTypes.BULKUPDATE, transaction },
    );
  }

  // Condición SQL que liga la tabla a la declaración (solo nombres de la constante de tablas).
  private condicionLiga(
    tabla: TablaEnvio,
    declaracionId: number,
  ): { condicion: string; replacements: Record<string, unknown> } {
    const { liga } = tabla;
    if (liga.tipo === 'directa') {
      return {
        condicion: 'declaracion_id = :declaracionId',
        replacements: { declaracionId },
      };
    }
    if (liga.tipo === 'polimorfica') {
      return {
        condicion: `${liga.campo}_type = :tipoLiga AND ${liga.campo}_id = :declaracionId`,
        replacements: {
          declaracionId,
          tipoLiga: TIPO_POLIMORFICO_DECLARACION,
        },
      };
    }
    return {
      condicion: `${liga.campo}_type = :tipoLiga AND ${liga.campo}_id IN (
        SELECT id FROM datos_parejas WHERE declaracion_id = :declaracionId AND deleted_at IS NULL)`,
      replacements: { declaracionId, tipoLiga: TIPO_POLIMORFICO_PAREJA },
    };
  }

  private consultar(
    sql: string,
    replacements: Record<string, unknown>,
  ): Promise<Fila[]> {
    return this.sequelize.query<Fila>(sql, {
      replacements,
      type: QueryTypes.SELECT,
    });
  }
}
