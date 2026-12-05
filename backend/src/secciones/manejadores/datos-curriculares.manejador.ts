import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import {
  ESTATUS_CURSANDO,
  NIVELES_SIN_CARRERA,
  TIPO_DECLARACION,
} from '../constantes-patrimonial';
import { DatosCurricularesDto } from '../dto/datos-curriculares.dto';
import { MotivoBaja } from '../modelos/catalogos.model';
import {
  DocumentoObtenido,
  EstatusEstudio,
  LugarUbicacion,
  Nivel,
} from '../modelos/catalogos-patrimonial.model';
import { DatoCurricular } from '../modelos/datos-curriculares.model';
import { exigirCatalogo } from './ayudas-patrimonial';
import { ManejadorTabla } from './manejador-tabla.base';

// Datos curriculares: múltiple, polimórfica (curricular_id + curricular_type).
@Injectable()
export class DatosCurricularesManejador extends ManejadorTabla<DatoCurricular> {
  readonly clave: SeccionClave = 'datos-curriculares';
  protected readonly clase = DatosCurricularesDto;
  // La tabla usa motivo_baja_id (no motivo_bajas_id).
  protected readonly columnaMotivoId = 'motivoBajaId';

  constructor(
    @InjectModel(DatoCurricular, 'declaranet')
    protected readonly modelo: typeof DatoCurricular,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(Nivel, 'declaranet')
    private readonly nivelModel: typeof Nivel,
    @InjectModel(EstatusEstudio, 'declaranet')
    private readonly estatusModel: typeof EstatusEstudio,
    @InjectModel(DocumentoObtenido, 'declaranet')
    private readonly documentoModel: typeof DocumentoObtenido,
    @InjectModel(LugarUbicacion, 'declaranet')
    private readonly lugarModel: typeof LugarUbicacion,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return {
      curricularId: declaracion.id,
      curricularType: TIPO_DECLARACION,
    };
  }

  protected async columnas(dto: object) {
    const d = dto as DatosCurricularesDto;
    await exigirCatalogo(this.nivelModel, d.nivelId, 'El nivel no es válido');
    await exigirCatalogo(
      this.estatusModel,
      d.estatusId,
      'El estatus no es válido',
    );
    await exigirCatalogo(
      this.documentoModel,
      d.documentoId,
      'El documento obtenido no es válido',
    );
    await exigirCatalogo(
      this.lugarModel,
      d.lugarUbicacionId,
      'El lugar donde se ubica no es válido',
    );
    return {
      nivelId: d.nivelId,
      institucionEducativa: d.institucionEducativa,
      carreraArea: d.carreraArea ?? null,
      estatusId: d.estatusId,
      documentoId: d.documentoId ?? null,
      fechaDocumento: d.fechaDocumento ?? null,
      lugarUbicacionId: d.lugarUbicacionId,
      observaciones: d.observaciones ?? null,
    };
  }

  // Limpia lo que no aplica: sin carrera en primaria/secundaria/bachillerato y sin documento ni
  // fecha mientras se cursa (como el JS del formulario viejo).
  protected antesDeGuardar(valores: Record<string, unknown>) {
    const salida = { ...valores };
    if (NIVELES_SIN_CARRERA.includes(Number(valores['nivelId']))) {
      salida['carreraArea'] = null;
    }
    if (Number(valores['estatusId']) === ESTATUS_CURSANDO) {
      salida['documentoId'] = null;
      salida['fechaDocumento'] = null;
    }
    return salida;
  }

  protected registro(f: DatoCurricular) {
    return {
      nivelId: f.nivelId,
      institucionEducativa: f.institucionEducativa,
      carreraArea: f.carreraArea,
      estatusId: f.estatusId,
      documentoId: f.documentoId,
      fechaDocumento: f.fechaDocumento,
      lugarUbicacionId: f.lugarUbicacionId,
      observaciones: f.observaciones,
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      niveles: await listarCatalogo(this.nivelModel, 'valor'),
      estatus: await listarCatalogo(this.estatusModel, 'valor'),
      documentos: await listarCatalogo(this.documentoModel, 'valor'),
      lugaresUbicacion: await listarCatalogo(this.lugarModel, 'valor'),
    };
  }
}
