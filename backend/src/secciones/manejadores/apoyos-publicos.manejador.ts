import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, ItemCatalogo, listarCatalogo } from '../catalogos';
import {
  ApoyoPublicoDto,
  FORMA_RECEPCION_MONETARIO,
  TIPO_APOYO_OTRO,
  TITULAR_APOYO_OTRO,
} from '../dto/apoyos-publicos.dto';
import { ApoyoBeneficio } from '../modelos/apoyos-publicos.model';
import { MotivoBaja } from '../modelos/catalogos.model';
import {
  FormaRecepcionIa,
  NivelGobiernoIa,
  ParentescoRelacionIa,
  TipoApoyoIa,
  TipoMonedaIa,
} from '../modelos/catalogos-intereses-a.model';
import {
  exigirCatalogo,
  exigirCatalogoSiHay,
  listarSin,
  siAplica,
} from './intereses-a.comun';
import { ManejadorTabla } from './manejador-tabla.base';

// Decisión P5: titular del apoyo = parentesco_relaciones (formulario, index y PDF viejos; beneficiarios_programas no se usa).
// No ofrece el id 19 (como el formulario viejo).
const TITULAR_EXCLUIDO = [19];

// Apoyos o beneficios públicos (múltiple), tabla apoyo_beneficio.
@Injectable()
export class ApoyosPublicosManejador extends ManejadorTabla<ApoyoBeneficio> {
  readonly clave: SeccionClave = 'apoyos-publicos';
  protected readonly clase = ApoyoPublicoDto;

  constructor(
    @InjectModel(ApoyoBeneficio, 'declaranet')
    protected readonly modelo: typeof ApoyoBeneficio,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(ParentescoRelacionIa, 'declaranet')
    private readonly titularModel: typeof ParentescoRelacionIa,
    @InjectModel(NivelGobiernoIa, 'declaranet')
    private readonly nivelModel: typeof NivelGobiernoIa,
    @InjectModel(TipoApoyoIa, 'declaranet')
    private readonly tipoApoyoModel: typeof TipoApoyoIa,
    @InjectModel(FormaRecepcionIa, 'declaranet')
    private readonly formaModel: typeof FormaRecepcionIa,
    @InjectModel(TipoMonedaIa, 'declaranet')
    private readonly monedaModel: typeof TipoMonedaIa,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object) {
    const d = dto as ApoyoPublicoDto;
    await exigirCatalogo(
      this.titularModel,
      d.titularApoyoId,
      'El titular del apoyo o beneficio no es válido',
      TITULAR_EXCLUIDO,
    );
    await exigirCatalogo(
      this.nivelModel,
      d.nivelOrdenGobiernoId,
      'El nivel u orden de gobierno no es válido',
    );
    await exigirCatalogo(
      this.tipoApoyoModel,
      d.tipoApoyoId,
      'El tipo de apoyo no es válido',
    );
    await exigirCatalogo(
      this.formaModel,
      d.formaRecepcionId,
      'La forma de recepción del beneficio no es válida',
    );
    await exigirCatalogoSiHay(
      this.monedaModel,
      d.tipoDeMonedaId,
      'El tipo de moneda no es válido',
    );
    return {
      titularApoyoId: d.titularApoyoId,
      especifiqueTitular: d.especifiqueTitular ?? null,
      nombrePrograma: d.nombrePrograma,
      nombreInstitucion: d.nombreInstitucion,
      nivelOrdenGobiernoId: d.nivelOrdenGobiernoId,
      tipoApoyoId: d.tipoApoyoId,
      especifiqueApoyo: d.especifiqueApoyo ?? null,
      formaRecepcionId: d.formaRecepcionId,
      especifiqueEspecie: d.especifiqueEspecie ?? null,
      tipoDeMonedaId: d.tipoDeMonedaId ?? null,
      montoMensual: d.montoMensual,
      aclaracionesObservaciones: d.aclaracionesObservaciones ?? null,
    };
  }

  // Monetario pide moneda; cualquier otra forma (en especie) pide la especie.
  protected antesDeGuardar(v: Record<string, unknown>) {
    const monetario = v.formaRecepcionId === FORMA_RECEPCION_MONETARIO;
    return {
      ...v,
      especifiqueTitular: siAplica(
        v.titularApoyoId === TITULAR_APOYO_OTRO,
        v.especifiqueTitular,
      ),
      especifiqueApoyo: siAplica(
        v.tipoApoyoId === TIPO_APOYO_OTRO,
        v.especifiqueApoyo,
      ),
      tipoDeMonedaId: siAplica(monetario, v.tipoDeMonedaId),
      especifiqueEspecie: siAplica(!monetario, v.especifiqueEspecie),
    };
  }

  protected registro(f: ApoyoBeneficio) {
    return {
      titularApoyoId: f.titularApoyoId,
      especifiqueTitular: f.especifiqueTitular,
      nombrePrograma: f.nombrePrograma,
      nombreInstitucion: f.nombreInstitucion,
      nivelOrdenGobiernoId: f.nivelOrdenGobiernoId,
      tipoApoyoId: f.tipoApoyoId,
      especifiqueApoyo: f.especifiqueApoyo,
      formaRecepcionId: f.formaRecepcionId,
      especifiqueEspecie: f.especifiqueEspecie,
      tipoDeMonedaId: f.tipoDeMonedaId,
      montoMensual: f.montoMensual,
      aclaracionesObservaciones: f.aclaracionesObservaciones,
    };
  }

  // Monedas: primero MXN y luego las demás por nombre (como el formulario viejo).
  private async monedas(): Promise<ItemCatalogo[]> {
    const filas = await this.monedaModel.findAll({
      attributes: ['id', 'valor', 'clave'],
      order: [['valor', 'ASC']],
    });
    const items = filas.map((f) => ({
      id: Number(f.id),
      nombre: String(f.valor ?? ''),
      mxn: f.clave === 'MXN',
    }));
    return [...items.filter((i) => i.mxn), ...items.filter((i) => !i.mxn)].map(
      ({ id, nombre }) => ({ id, nombre }),
    );
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      titulares: await listarSin(
        this.titularModel,
        'valor',
        TITULAR_EXCLUIDO,
        'nombre',
      ),
      nivelesGobierno: await listarCatalogo(this.nivelModel, 'valor'),
      tiposApoyo: await listarCatalogo(this.tipoApoyoModel, 'valor'),
      formasRecepcion: await listarCatalogo(this.formaModel, 'valor'),
      monedas: await this.monedas(),
    };
  }
}
