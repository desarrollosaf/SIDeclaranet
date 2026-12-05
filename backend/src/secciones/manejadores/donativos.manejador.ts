import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import {
  DonativoDto,
  FORMA_ESPECIE,
  FORMA_OTRO,
  TITULAR_DEPENDIENTE,
  TITULAR_FUNDACION,
} from '../dto/donativos.dto';
import {
  FormaRecepcionDonativoIb,
  TipoDonativoIb,
  TipoMonedaIb,
  TipoTitularDonativoIb,
} from '../modelos/catalogos-intereses-b.model';
import { MotivoBaja } from '../modelos/catalogos.model';
import { Donativo } from '../modelos/donativos.model';
import { exigirCatalogo, listarMonedas, unir } from './intereses-b.comun';
import { ManejadorTabla } from './manejador-tabla.base';

// Donativos (múltiple): tabla donativos, filtrada por la declaración.
@Injectable()
export class DonativosManejador extends ManejadorTabla<Donativo> {
  readonly clave: SeccionClave = 'donativos';
  protected readonly clase = DonativoDto;

  constructor(
    @InjectModel(Donativo, 'declaranet')
    protected readonly modelo: typeof Donativo,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(TipoDonativoIb, 'declaranet')
    private readonly tipoDonativoModel: typeof TipoDonativoIb,
    @InjectModel(TipoTitularDonativoIb, 'declaranet')
    private readonly titularModel: typeof TipoTitularDonativoIb,
    @InjectModel(FormaRecepcionDonativoIb, 'declaranet')
    private readonly formaModel: typeof FormaRecepcionDonativoIb,
    @InjectModel(TipoMonedaIb, 'declaranet')
    private readonly monedaModel: typeof TipoMonedaIb,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object) {
    const d = dto as DonativoDto;
    await exigirCatalogo(
      this.tipoDonativoModel,
      d.tipoDonativosId,
      'El tipo de donativo no es válido',
    );
    await exigirCatalogo(
      this.titularModel,
      d.titularId,
      'El titular del donativo no es válido',
    );
    await exigirCatalogo(
      this.formaModel,
      d.formaRecepcionId,
      'La forma de recepción del donativo no es válida',
    );
    await exigirCatalogo(
      this.monedaModel,
      d.tipoMondedaId,
      'El tipo de moneda no es válido',
    );
    return {
      tipoDonativosId: d.tipoDonativosId,
      titularId: d.titularId,
      especifiqueDependiente: d.especifiqueDependiente ?? null,
      especifiqueFundacion: d.especifiqueFundacion ?? null,
      formaRecepcionId: d.formaRecepcionId,
      especifiqueOtro: d.especifiqueOtro ?? null,
      especifiqueDonativo: d.especifiqueDonativo ?? null,
      montoDonativo: d.montoDonativo,
      tipoMondedaId: d.tipoMondedaId,
      observaciones: d.observaciones ?? null,
    };
  }

  // Limpia los «especifique» que no aplican al titular y a la forma de recepción elegidos.
  protected antesDeGuardar(valores: Record<string, unknown>) {
    const v = { ...valores };
    if (v.titularId !== TITULAR_DEPENDIENTE) v.especifiqueDependiente = null;
    if (v.titularId !== TITULAR_FUNDACION) v.especifiqueFundacion = null;
    if (v.formaRecepcionId !== FORMA_OTRO) v.especifiqueOtro = null;
    if (v.formaRecepcionId !== FORMA_ESPECIE) v.especifiqueDonativo = null;
    return v;
  }

  protected registro(f: Donativo) {
    return {
      tipoDonativosId: f.tipoDonativosId,
      titularId: f.titularId,
      especifiqueDependiente: f.especifiqueDependiente,
      especifiqueFundacion: f.especifiqueFundacion,
      formaRecepcionId: f.formaRecepcionId,
      especifiqueOtro: f.especifiqueOtro,
      especifiqueDonativo: f.especifiqueDonativo,
      montoDonativo: f.montoDonativo,
      tipoMondedaId: f.tipoMondedaId,
      observaciones: f.observaciones,
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      tiposDonativo: await listarCatalogo(this.tipoDonativoModel, 'valor'),
      titulares: await listarCatalogo(this.titularModel, 'valor', 'nombre'),
      formasRecepcion: await listarCatalogo(this.formaModel, 'valor'),
      monedas: await listarMonedas(this.monedaModel),
    };
  }
}
