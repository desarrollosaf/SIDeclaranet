import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import {
  BeneficioPrivadoDto,
  BENEFICIARIO_OTRO,
  FORMA_MONETARIA,
  SECTOR_OTRO,
  TIPO_BENEFICIO_OTRO,
} from '../dto/beneficios-privados.dto';
import { PERSONA_FISICA } from '../dto/intereses-b.comun';
import { BeneficioPrivado } from '../modelos/beneficios-privados.model';
import {
  BeneficiarioProgramaIb,
  FormaRecepcionIb,
  RegimenFiscalIb,
  SectorIb,
  TipoBeneficioIb,
  TipoMonedaIb,
} from '../modelos/catalogos-intereses-b.model';
import { MotivoBaja } from '../modelos/catalogos.model';
import { exigirCatalogo, listarMonedas, unir } from './intereses-b.comun';
import { ManejadorTabla } from './manejador-tabla.base';

// Beneficios privados (múltiple): tabla beneficios_privados, filtrada por la declaración.
@Injectable()
export class BeneficiosPrivadosManejador extends ManejadorTabla<BeneficioPrivado> {
  readonly clave: SeccionClave = 'beneficios-privados';
  protected readonly clase = BeneficioPrivadoDto;

  constructor(
    @InjectModel(BeneficioPrivado, 'declaranet')
    protected readonly modelo: typeof BeneficioPrivado,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(TipoBeneficioIb, 'declaranet')
    private readonly tipoBeneficioModel: typeof TipoBeneficioIb,
    @InjectModel(BeneficiarioProgramaIb, 'declaranet')
    private readonly beneficiarioModel: typeof BeneficiarioProgramaIb,
    @InjectModel(SectorIb, 'declaranet')
    private readonly sectorModel: typeof SectorIb,
    @InjectModel(RegimenFiscalIb, 'declaranet')
    private readonly regimenModel: typeof RegimenFiscalIb,
    @InjectModel(FormaRecepcionIb, 'declaranet')
    private readonly formaRecepcionModel: typeof FormaRecepcionIb,
    @InjectModel(TipoMonedaIb, 'declaranet')
    private readonly monedaModel: typeof TipoMonedaIb,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object) {
    const d = dto as BeneficioPrivadoDto;
    await exigirCatalogo(
      this.tipoBeneficioModel,
      d.tipoBeneficioId,
      'El tipo de beneficio no es válido',
    );
    await exigirCatalogo(
      this.beneficiarioModel,
      d.beneficiarioId,
      'El beneficiario no es válido',
    );
    await exigirCatalogo(
      this.sectorModel,
      d.sectorId,
      'El sector productivo no es válido',
    );
    await exigirCatalogo(
      this.regimenModel,
      d.otorganteId,
      'El otorgante no es válido',
    );
    await exigirCatalogo(
      this.formaRecepcionModel,
      d.formaRecepcionId,
      'La forma de recepción no es válida',
    );
    if (d.formaRecepcionId === FORMA_MONETARIA) {
      await exigirCatalogo(
        this.monedaModel,
        d.tipoMonedasId,
        'El tipo de moneda no es válido',
      );
    }
    return {
      tipoBeneficioId: d.tipoBeneficioId,
      tipoBeneficio: d.tipoBeneficio ?? null,
      beneficiarioId: d.beneficiarioId,
      beneficiario: d.beneficiario ?? null,
      sectorId: d.sectorId,
      sector: d.sector ?? null,
      otorganteId: d.otorganteId,
      nombreOtorgante: d.nombreOtorgante ?? null,
      rfcOtorgante: d.rfcOtorgante ?? null,
      razonSocialOtorgante: d.razonSocialOtorgante ?? null,
      rfcOtorganteM: d.rfcOtorganteM ?? null,
      formaRecepcionId: d.formaRecepcionId,
      tipoMonedasId: d.tipoMonedasId ?? null,
      especie: d.especie ?? null,
      montoMensual: d.montoMensual ?? null,
      aclaraciones: d.aclaraciones ?? null,
    };
  }

  // Limpia lo que no aplica según las opciones elegidas (nunca se confía en el cliente).
  protected antesDeGuardar(valores: Record<string, unknown>) {
    const v = { ...valores };
    if (v.tipoBeneficioId !== TIPO_BENEFICIO_OTRO) v.tipoBeneficio = null;
    if (v.beneficiarioId !== BENEFICIARIO_OTRO) v.beneficiario = null;
    if (v.sectorId !== SECTOR_OTRO) v.sector = null;
    if (v.otorganteId === PERSONA_FISICA) {
      v.razonSocialOtorgante = null;
      v.rfcOtorganteM = null;
    } else {
      v.nombreOtorgante = null;
      v.rfcOtorgante = null;
    }
    if (v.formaRecepcionId === FORMA_MONETARIA) {
      v.especie = null;
    } else {
      v.tipoMonedasId = null;
      v.montoMensual = null;
    }
    return v;
  }

  protected registro(f: BeneficioPrivado) {
    return {
      tipoBeneficioId: f.tipoBeneficioId,
      tipoBeneficio: f.tipoBeneficio,
      beneficiarioId: f.beneficiarioId,
      beneficiario: f.beneficiario,
      sectorId: f.sectorId,
      sector: f.sector,
      otorganteId: f.otorganteId,
      nombreOtorgante: f.nombreOtorgante,
      rfcOtorgante: f.rfcOtorgante,
      razonSocialOtorgante: f.razonSocialOtorgante,
      rfcOtorganteM: f.rfcOtorganteM,
      formaRecepcionId: f.formaRecepcionId,
      tipoMonedasId: f.tipoMonedasId,
      especie: f.especie,
      montoMensual: f.montoMensual,
      aclaraciones: f.aclaraciones,
      // Para la lista: nombre o razón social del otorgante.
      nombreOtorganteLista: unir(f.nombreOtorgante, f.razonSocialOtorgante),
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      tiposBeneficio: await listarCatalogo(this.tipoBeneficioModel, 'valor'),
      beneficiarios: await listarCatalogo(this.beneficiarioModel, 'valor'),
      sectores: await listarCatalogo(this.sectorModel, 'valor'),
      otorgantes: await listarCatalogo(this.regimenModel, 'valor'),
      formasRecepcion: await listarCatalogo(this.formaRecepcionModel, 'valor'),
      monedas: await listarMonedas(this.monedaModel),
    };
  }
}
