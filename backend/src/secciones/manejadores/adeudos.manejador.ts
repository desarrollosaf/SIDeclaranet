import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import {
  AdeudoDto,
  TIPO_ADEUDO_OTRO,
  TITULARES_CON_CODEUDOR,
} from '../dto/adeudos.dto';
import {
  AdeudoPasivo,
  AdeudoPasivoCuentaSaldo,
} from '../modelos/adeudos.model';
import { Entidad, MotivoBaja, Pais } from '../modelos/catalogos.model';
import {
  PersonasLugarUbicacion,
  PersonasTipoAdeudo,
  PersonasTipoMoneda,
  PersonasTipoPersona,
  PersonasTitularInversion,
} from '../modelos/catalogos-personas.model';
import { validarDto } from '../validar-dto';
import { ManejadorTabla } from './manejador-tabla.base';
import {
  exigirEnCatalogo,
  LUGAR_MEXICO,
  LUGAR_EXTRANJERO,
} from './personas-comunes';

const PERSONA_MORAL = 2;

// Adeudos y pasivos: sección múltiple en adeudos_pasivos (sin hijos).
@Injectable()
export class AdeudosManejador extends ManejadorTabla<AdeudoPasivo> {
  readonly clave: SeccionClave = 'adeudos';
  protected readonly clase = AdeudoDto;

  constructor(
    @InjectModel(AdeudoPasivo, 'declaranet')
    protected readonly modelo: typeof AdeudoPasivo,
    @InjectModel(AdeudoPasivoCuentaSaldo, 'declaranet')
    private readonly saldoModel: typeof AdeudoPasivoCuentaSaldo,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(PersonasTitularInversion, 'declaranet')
    private readonly titularModel: typeof PersonasTitularInversion,
    @InjectModel(PersonasTipoAdeudo, 'declaranet')
    private readonly tipoAdeudoModel: typeof PersonasTipoAdeudo,
    @InjectModel(PersonasTipoPersona, 'declaranet')
    private readonly tipoPersonaModel: typeof PersonasTipoPersona,
    @InjectModel(PersonasTipoMoneda, 'declaranet')
    private readonly monedaModel: typeof PersonasTipoMoneda,
    @InjectModel(PersonasLugarUbicacion, 'declaranet')
    private readonly ubicacionModel: typeof PersonasLugarUbicacion,
    @InjectModel(Entidad, 'declaranet')
    private readonly entidadModel: typeof Entidad,
    @InjectModel(Pais, 'declaranet')
    private readonly paisModel: typeof Pais,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object) {
    const d = dto as AdeudoDto;
    await exigirEnCatalogo(
      this.titularModel,
      d.titularAdeudoId,
      'El titular del adeudo no es válido',
    );
    await exigirEnCatalogo(
      this.tipoAdeudoModel,
      d.tipoAdeudoId,
      'El tipo de adeudo no es válido',
    );
    await exigirEnCatalogo(
      this.monedaModel,
      d.tipoMoneda,
      'El tipo de moneda no es válido',
    );
    await exigirEnCatalogo(
      this.tipoPersonaModel,
      d.tipoOtorganteId,
      'El otorgante del crédito no es válido',
    );
    await exigirEnCatalogo(
      this.ubicacionModel,
      d.ubicacionAdeudoId,
      'La localización del adeudo no es válida',
    );
    const copropiedad = TITULARES_CON_CODEUDOR.includes(d.titularAdeudoId);
    if (copropiedad) {
      await exigirEnCatalogo(
        this.tipoPersonaModel,
        d.codeudorId,
        'El tipo de persona del codeudor no es válido',
      );
      this.validarRfc(
        d.rfcCodeudor,
        d.codeudorId === PERSONA_MORAL,
        'codeudor',
        true,
      );
    }
    this.validarRfc(
      d.rfcOtorgante,
      d.tipoOtorganteId === PERSONA_MORAL,
      'otorgante',
      false,
    );
    const mexico = d.ubicacionAdeudoId === LUGAR_MEXICO;
    const extranjero = d.ubicacionAdeudoId === LUGAR_EXTRANJERO;
    if (mexico) {
      await exigirEnCatalogo(
        this.entidadModel,
        d.entidadFederativa,
        'La entidad federativa no es válida',
      );
    }
    if (extranjero) {
      await exigirEnCatalogo(this.paisModel, d.paisId, 'El país no es válido');
    }
    return {
      titularAdeudoId: d.titularAdeudoId,
      tipoAdeudoId: d.tipoAdeudoId,
      especifiqueAdeudo:
        d.tipoAdeudoId === TIPO_ADEUDO_OTRO
          ? (d.especifiqueAdeudo ?? null)
          : null,
      plazoMeses: d.plazoMeses,
      numeroCuenta: d.numeroCuenta,
      fechaAdquisicion: d.fechaAdquisicion,
      montoAdeudo: d.montoAdeudo,
      tipoMoneda: d.tipoMoneda,
      saldoInsoluto: d.saldoInsoluto,
      // Codeudor: solo con titular en copropiedad con terceros.
      codeudorId: copropiedad ? (d.codeudorId ?? null) : null,
      nombreCodeudor: copropiedad ? (d.nombreCodeudor ?? null) : null,
      rfcCodeudor: copropiedad ? (d.rfcCodeudor ?? null) : null,
      tipoOtorganteId: d.tipoOtorganteId,
      nombreOtorgante: d.nombreOtorgante,
      rfcOtorgante: d.rfcOtorgante ?? null,
      ubicacionAdeudoId: d.ubicacionAdeudoId,
      entidadFederativa: mexico ? (d.entidadFederativa ?? null) : null,
      paisId: extranjero ? (d.paisId ?? null) : null,
      aclaracionesObservaciones: d.aclaracionesObservaciones ?? null,
    };
  }

  // Persona moral: 12 caracteres (3 letras). Persona física: 13 (codeudor) o 10 a 13 (otorgante).
  private validarRfc(
    rfc: string | null | undefined,
    moral: boolean,
    quien: string,
    exacto13: boolean,
  ): void {
    if (!rfc) return;
    const valido = moral
      ? /^[A-Z&Ñ]{3}\d{6}[A-Z0-9]{3}$/.test(rfc)
      : exacto13
        ? /^[A-Z&Ñ]{4}\d{6}[A-Z0-9]{3}$/.test(rfc)
        : /^[A-Z&Ñ]{4}\d{6}[A-Z0-9]{0,3}$/.test(rfc);
    if (!valido) {
      throw new BadRequestException(
        `El RFC del ${quien} no corresponde al tipo de persona`,
      );
    }
  }

  /**
   * Un adeudo ya enviado guarda el saldo de referencia (el de la declaración enviada) y, al
   * modificarlo, calcula el porcentaje de cambio del saldo insoluto, como el viejo.
   */
  override async actualizar(
    declaracion: Declaracion,
    registroId: number,
    body: unknown,
  ): Promise<void> {
    const dto = await validarDto(AdeudoDto, body);
    const previo = await this.modelo.findOne({
      where: { ...this.vigentes(declaracion), id: registroId } as never,
    });
    const enviado = !!previo?.enviado;
    const saldoPrevio = previo?.saldoInsoluto ?? 0;
    const montoPrevio = previo?.montoAdeudo;
    await super.actualizar(declaracion, registroId, body);
    if (!enviado) return;
    let referencia = await this.saldoModel.findOne({
      where: { adeudoPasivoId: registroId },
    });
    if (!referencia) {
      referencia = await this.saldoModel.create({
        adeudoPasivoId: registroId,
        saldo: String(saldoPrevio),
      });
    }
    // Si cambió el monto original, el saldo de referencia pasa a ser el nuevo monto.
    if (dto.montoAdeudo !== montoPrevio) {
      await referencia.update({ saldo: String(dto.montoAdeudo) });
    }
    await this.modelo.update(
      {
        porcentaje: porcentajeCambio(
          Number(referencia.saldo),
          dto.saldoInsoluto,
        ),
      },
      { where: { id: registroId } },
    );
  }

  protected registro(f: AdeudoPasivo) {
    return {
      titularAdeudoId: f.titularAdeudoId,
      tipoAdeudoId: f.tipoAdeudoId,
      especifiqueAdeudo: f.especifiqueAdeudo,
      plazoMeses: f.plazoMeses,
      numeroCuenta: f.numeroCuenta,
      fechaAdquisicion: f.fechaAdquisicion,
      montoAdeudo: f.montoAdeudo,
      tipoMoneda: f.tipoMoneda,
      saldoInsoluto: f.saldoInsoluto,
      codeudorId: f.codeudorId,
      nombreCodeudor: f.nombreCodeudor,
      rfcCodeudor: f.rfcCodeudor,
      tipoOtorganteId: f.tipoOtorganteId,
      nombreOtorgante: f.nombreOtorgante,
      rfcOtorgante: f.rfcOtorgante,
      ubicacionAdeudoId: f.ubicacionAdeudoId,
      entidadFederativa: f.entidadFederativa,
      paisId: f.paisId,
      aclaracionesObservaciones: f.aclaracionesObservaciones,
      porcentaje: f.porcentaje,
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    // Monedas: el peso mexicano primero y el resto por nombre (como el viejo).
    const monedas = await this.monedaModel.findAll({
      attributes: ['id', 'clave', 'valor'],
    });
    const ordenadas = [...monedas].sort((a, b) =>
      a.clave === 'MXN'
        ? -1
        : b.clave === 'MXN'
          ? 1
          : a.valor.localeCompare(b.valor, 'es'),
    );
    return {
      titulares: await listarCatalogo(this.titularModel, 'valor'),
      tiposAdeudo: await listarCatalogo(this.tipoAdeudoModel, 'valor'),
      tiposPersona: await listarCatalogo(this.tipoPersonaModel, 'valor'),
      monedas: ordenadas.map((m) => ({ id: Number(m.id), nombre: m.valor })),
      ubicaciones: await listarCatalogo(this.ubicacionModel, 'valor'),
      entidades: await listarCatalogo(this.entidadModel, 'entidad'),
      paises: await listarCatalogo(this.paisModel, 'valor'),
    };
  }
}

/** Variación del saldo respecto a la referencia, como texto ("-20%", "+5%"). */
export function porcentajeCambio(inicial: number, actual: number): string {
  if (inicial === 0 && actual === 0) return '0%';
  // Supuesto: el viejo dividía entre cero (error) cuando el saldo de referencia era 0.
  if (inicial === 0) return '+100%';
  if (inicial > actual) {
    return `-${Math.round(((inicial - actual) * 100) / inicial)}%`;
  }
  return `+${Math.round(((actual - inicial) * 100) / inicial)}%`;
}
