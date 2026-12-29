import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { randomUUID } from 'crypto';
import { Op, QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import type { ArchivoSubido } from '../common/archivo-subido';
import { hoyMexico, ZONA_MEXICO } from '../common/fechas';
import { Aclaracion } from '../database/models/aclaracion.model';
import { Declaracion } from '../database/models/declaracion.model';
import { DocumentoSatAclaracion } from '../database/models/documento-sat-aclaracion.model';
import { PeriodoAclaracion } from '../database/models/periodo-aclaracion.model';
import { TIPO_MOVIMIENTO } from '../declaracion/constantes';
import { estaEnviada } from '../declaracion/declaracion-acceso.service';
import {
  buscarSeccion,
  SECCIONES,
  Seccion,
  SeccionClave,
} from '../declaracion/secciones.catalogo';
import { TurnosDeclaracionService } from '../declaracion/turnos-declaracion.service';
import { versionDeclaracion } from '../declaracion/version-declaracion';
import { DeclaracionPdfService } from '../declaraciones-pdf/declaracion-pdf.service';
import { ArchivosService } from '../documentos/archivos.service';
import { validarPdf } from '../documentos/validar-pdf';
import { CARPETA_FISCAL } from '../fiscal/fiscal.service';
import { DESTINOS_ACLARACION, DestinoAclaracion } from './destinos-aclaracion';
import { AclaracionPropia, aclaracionesPropias } from './duenos-aclaracion';

export type EstadoAclaracion = 'no-disponible' | 'disponible' | 'enviada';

export interface SeccionAclaracion {
  clave: SeccionClave;
  nombre: string;
  observaciones: string | null;
  tieneArchivo: boolean;
}

export const MENSAJE_FUERA_DE_PERIODO =
  'La declaración no está en periodo de aclaración';
export const MENSAJE_ACLARACION_ENVIADA = 'La aclaración ya fue enviada';
export const MENSAJE_SECCION_NO_APLICA =
  'La sección no aplica a esta declaración';
export const MENSAJE_SECCION_SIN_DATOS =
  'La sección no tiene información que aclarar';
const CLAVE_FISCAL: SeccionClave = 'declaracion-fiscal';

@Injectable()
export class AclaracionesService {
  constructor(
    @InjectModel(Aclaracion, 'declaranet')
    private readonly aclaracionModel: typeof Aclaracion,
    @InjectModel(DocumentoSatAclaracion, 'declaranet')
    private readonly documentoModel: typeof DocumentoSatAclaracion,
    @InjectModel(PeriodoAclaracion, 'declaranet')
    private readonly periodoModel: typeof PeriodoAclaracion,
    @InjectConnection('declaranet') private readonly declaranet: Sequelize,
    @InjectConnection() private readonly principal: Sequelize,
    private readonly archivos: ArchivosService,
    private readonly config: ConfigService,
    private readonly pdfDeclaracion: DeclaracionPdfService,
    private readonly turnos: TurnosDeclaracionService,
  ) {}

  /**
   * Estado de la aclaración de una declaración: la usan el inicio (botón "Aclaraciones")
   * y cada escritura. Disponible = enviada, sin aclaración enviada y dentro de un periodo.
   */
  async estado(
    declaracion: Pick<
      Declaracion,
      | 'estatusDeclaracionId'
      | 'fechaEnvio'
      | 'fechaEnvioAclaracion'
      | 'tipoMovimientoId'
      | 'fechaDeclaracion'
    >,
    hoy: string = hoyMexico(),
  ): Promise<EstadoAclaracion> {
    if (declaracion.fechaEnvioAclaracion) return 'enviada';
    if (!estaEnviada(declaracion) || declaracion.tipoMovimientoId == null) {
      return 'no-disponible';
    }
    const periodo = await this.periodoModel.findOne({
      where: {
        tipoMovimientoId: declaracion.tipoMovimientoId,
        fechaInicio: { [Op.lte]: hoy },
        fechaFin: { [Op.gte]: hoy },
        [Op.or]: [
          { fechaDeclaracion: null },
          { fechaDeclaracion: declaracion.fechaDeclaracion },
        ],
      },
    });
    return periodo ? 'disponible' : 'no-disponible';
  }

  /** Secciones que aplican a la declaración con su aclaración actual. */
  async listar(declaracion: Declaracion): Promise<{
    estado: EstadoAclaracion;
    secciones: SeccionAclaracion[];
  }> {
    const estado = await this.estado(declaracion);
    const secciones = await this.seccionesQueAplican(declaracion);
    const propias = await aclaracionesPropias(
      this.declaranet,
      declaracion.id,
      secciones.map((s) => DESTINOS_ACLARACION[s.clave]),
    );
    const resultado: SeccionAclaracion[] = [];
    for (const s of secciones) {
      const aclaracion = propias.get(DESTINOS_ACLARACION[s.clave].clavePdf);
      resultado.push({
        clave: s.clave,
        nombre: s.nombre,
        observaciones: aclaracion?.observaciones ?? null,
        tieneArchivo:
          s.clave === CLAVE_FISCAL && aclaracion
            ? await this.archivos.existe(
                (await this.documentoDe(aclaracion.id))?.ruta,
              )
            : false,
      });
    }
    return { estado, secciones: resultado };
  }

  /** De una en una por declaración: un doble clic no crea dos aclaraciones. */
  guardar(
    declaracion: Declaracion,
    clave: string,
    observaciones: string | undefined,
    archivo: ArchivoSubido | undefined,
  ): Promise<SeccionAclaracion> {
    return this.turnos.enTurno(declaracion.id, () =>
      this.guardarEnTurno(declaracion, clave, observaciones, archivo),
    );
  }

  private async guardarEnTurno(
    declaracion: Declaracion,
    clave: string,
    observaciones: string | undefined,
    archivo: ArchivoSubido | undefined,
  ): Promise<SeccionAclaracion> {
    await declaracion.reload(); // pudo enviarse mientras esperaba su turno
    await this.exigirDisponible(declaracion);
    const seccion = await this.seccionQueAplica(declaracion, clave);
    if (archivo && seccion.clave !== CLAVE_FISCAL) {
      throw new BadRequestException(
        'Solo la declaración fiscal admite un archivo',
      );
    }
    if (archivo) validarPdf(archivo, this.maxMb);

    const destino = DESTINOS_ACLARACION[seccion.clave];
    const texto = observaciones ?? '';
    const ahora = fechaHora(new Date());
    const propia = await this.buscar(declaracion.id, destino);
    let aclaracionId: number;
    if (propia) {
      aclaracionId = propia.id;
      // El dueño se anota antes de cambiar la fecha: sin él, la fila vieja se decide
      // por esa fecha y podría pasar a otra declaración.
      await this.anotarOrigen(aclaracionId, declaracion.id);
      await this.aclaracionModel.update(
        { observaciones: texto, fechaAclaracion: ahora },
        { where: { id: aclaracionId } },
      );
    } else {
      aclaracionId = await this.crear(declaracion.id, destino, texto, ahora);
    }

    let tieneArchivo = false;
    if (seccion.clave === CLAVE_FISCAL) {
      const documento = await this.documentoDe(aclaracionId);
      if (archivo) {
        const ruta = await this.archivos.guardar(
          CARPETA_FISCAL,
          `${randomUUID()}.pdf`,
          archivo.buffer,
        );
        const anterior = documento?.ruta ?? null;
        if (documento) await documento.update({ ruta });
        else
          await this.documentoModel.create({
            aclaracionId,
            ruta,
          });
        if (anterior && anterior !== ruta)
          await this.archivos.eliminar(anterior);
        tieneArchivo = true;
      } else {
        tieneArchivo = await this.archivos.existe(documento?.ruta);
      }
    }
    // Un borrador guardado también cambia el PDF: tocamos updated_at de la declaración para
    // que el "sello" del PDF guardado cambie y la próxima apertura lo rearme (como el sistema
    // anterior, que lo regenera cada vez). La aclaración enviada ya mueve updated_at al fijar
    // su fecha de envío.
    await this.declaranet.query(
      'UPDATE declaraciones SET updated_at = :ahora WHERE id = :id',
      { replacements: { ahora, id: declaracion.id }, type: QueryTypes.UPDATE },
    );

    return {
      clave: seccion.clave,
      nombre: seccion.nombre,
      observaciones: texto,
      tieneArchivo,
    };
  }

  async descargarFiscal(declaracion: Declaracion): Promise<StreamableFile> {
    const aclaracion = await this.buscar(
      declaracion.id,
      DESTINOS_ACLARACION[CLAVE_FISCAL],
    );
    const documento = aclaracion ? await this.documentoDe(aclaracion.id) : null;
    return this.archivos.descargar(documento?.ruta, 'inline');
  }

  /** Cierra la aclaración (fecha_envio_aclaracion); después ya no se puede cambiar. */
  enviar(declaracion: Declaracion): Promise<{ fechaEnvioAclaracion: string }> {
    return this.turnos.enTurno(declaracion.id, () =>
      this.enviarEnTurno(declaracion),
    );
  }

  private async enviarEnTurno(
    declaracion: Declaracion,
  ): Promise<{ fechaEnvioAclaracion: string }> {
    await declaracion.reload();
    await this.exigirDisponible(declaracion);
    const fechaEnvioAclaracion = hoyMexico();
    await declaracion.update({ fechaEnvioAclaracion });
    // La aclaración cambia el contenido del PDF: se vuelve a armar y guardar en segundo
    // plano (sin await) para que la versión vigente quede en caché. Si falla, se arma en
    // la primera apertura.
    void this.pdfDeclaracion
      .precalentarCache(declaracion.servidorPublicoId, declaracion.id)
      .catch(() => undefined);
    return { fechaEnvioAclaracion };
  }

  private async exigirDisponible(declaracion: Declaracion): Promise<void> {
    const estado = await this.estado(declaracion);
    if (estado === 'enviada') {
      throw new ConflictException(MENSAJE_ACLARACION_ENVIADA);
    }
    if (estado !== 'disponible') {
      throw new ConflictException(MENSAJE_FUERA_DE_PERIODO);
    }
  }

  private async seccionesQueAplican(
    declaracion: Declaracion,
  ): Promise<Seccion[]> {
    const version = versionDeclaracion(
      declaracion.nivelCargo ??
        (await this.nivelDelServidor(declaracion.servidorPublicoId)),
    );
    const tipo = declaracion.tipoMovimientoId ?? 0;
    return SECCIONES.filter(
      (s) =>
        !(s.soloCompleta && version === 'reducida') &&
        !s.excluirEnTipos.includes(tipo) &&
        // La de intereses (tipo 5) no lleva el bloque patrimonial.
        !(tipo === TIPO_MOVIMIENTO.INTERESES && s.grupo === 'patrimonial'),
    );
  }

  private async seccionQueAplica(
    declaracion: Declaracion,
    clave: string,
  ): Promise<Seccion> {
    if (!buscarSeccion(clave)) {
      throw new NotFoundException('Sección no encontrada');
    }
    const seccion = (await this.seccionesQueAplican(declaracion)).find(
      (s) => s.clave === clave,
    );
    if (!seccion) throw new BadRequestException(MENSAJE_SECCION_NO_APLICA);
    return seccion;
  }

  private async nivelDelServidor(servidorId: number): Promise<string | null> {
    const filas = await this.principal.query<{ nivel_cargo: string | null }>(
      'SELECT nivel_cargo FROM servidores_publicos WHERE id = :servidorId',
      { type: QueryTypes.SELECT, replacements: { servidorId } },
    );
    return filas[0]?.nivel_cargo ?? null;
  }

  /** Ids de los registros vigentes de la sección, del primero al último. */
  private async registros(
    declaracionId: number,
    destino: DestinoAclaracion,
  ): Promise<number[]> {
    if (!destino.tabla) return [declaracionId];
    const condiciones = [`\`${destino.claveDeclaracion}\` = :declaracionId`];
    const replacements: Record<string, unknown> = { declaracionId };
    if (destino.tipoColumna) {
      condiciones.push(`\`${destino.tipoColumna}\` = :tipoValor`);
      replacements['tipoValor'] = destino.tipoValor;
    }
    if (destino.soft) condiciones.push('deleted_at IS NULL');
    const filas = await this.declaranet.query<{ id: number }>(
      `SELECT \`${destino.pk}\` AS id FROM \`${destino.tabla}\` WHERE ${condiciones.join(' AND ')} ORDER BY \`${destino.pk}\``,
      { type: QueryTypes.SELECT, replacements },
    );
    return filas.map((f) => Number(f.id));
  }

  /** Aclaración actual de la sección que es de esta declaración, como la lee el PDF. */
  private async buscar(
    declaracionId: number,
    destino: DestinoAclaracion,
  ): Promise<AclaracionPropia | null> {
    const propias = await aclaracionesPropias(this.declaranet, declaracionId, [
      destino,
    ]);
    return propias.get(destino.clavePdf) ?? null;
  }

  /** Crea la aclaración y anota su dueño; sin transacción porque la tabla es MyISAM. */
  private async crear(
    declaracionId: number,
    destino: DestinoAclaracion,
    observaciones: string,
    fechaAclaracion: string,
  ): Promise<number> {
    const creada = await this.aclaracionModel.create({
      aclaracionableId: await this.idParaNueva(declaracionId, destino),
      aclaracionableType: destino.tipo,
      observaciones,
      fechaAclaracion,
    });
    const id = Number(creada.id);
    try {
      await this.anotarOrigen(id, declaracionId);
    } catch (error) {
      await this.aclaracionModel.destroy({ where: { id }, force: true });
      throw error;
    }
    return id;
  }

  private async anotarOrigen(
    aclaracionId: number,
    declaracionId: number,
  ): Promise<void> {
    await this.declaranet.query(
      'INSERT INTO aclaraciones_origen (aclaracion_id, declaracion_id) VALUES (:aclaracionId, :declaracionId) ON DUPLICATE KEY UPDATE declaracion_id = VALUES(declaracion_id)',
      {
        replacements: { aclaracionId, declaracionId },
        type: QueryTypes.INSERT,
      },
    );
  }

  /** Id con el que se crea: el del primer registro o, sin registros, el de la declaración. */
  private async idParaNueva(
    declaracionId: number,
    destino: DestinoAclaracion,
  ): Promise<number> {
    const [primero] = await this.registros(declaracionId, destino);
    if (primero !== undefined) return primero;
    if (destino.conRespaldo) return declaracionId;
    throw new BadRequestException(MENSAJE_SECCION_SIN_DATOS);
  }

  private documentoDe(aclaracionId: number) {
    return this.documentoModel.findOne({
      where: { aclaracionId },
      order: [['id', 'ASC']],
    });
  }

  private get maxMb(): number {
    return this.config.get<number>('archivos.maxMb') ?? 5;
  }
}

/** "YYYY-MM-DD HH:mm:ss" en hora de México (fecha_aclaracion es texto en la tabla vieja). */
export function fechaHora(fecha: Date): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_MEXICO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(fecha);
  const v = (t: string) => partes.find((p) => p.type === t)?.value ?? '00';
  return `${v('year')}-${v('month')}-${v('day')} ${v('hour')}:${v('minute')}:${v('second')}`;
}
