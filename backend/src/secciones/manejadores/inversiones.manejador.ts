import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WhereOptions } from 'sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { TIPO_OPERACION } from '../../declaracion/constantes';
import { Catalogos, listarCatalogo } from '../catalogos';
import {
  TIPO_PERSONA_FISICA,
  TIPO_PERSONA_MORAL,
  TITULARES_INVERSION_TERCERO,
  UBICACION_EXTRANJERO,
  UBICACION_MEXICO,
} from '../dto/bienes-comunes';
import { InversionDto } from '../dto/inversiones.dto';
import {
  BienSubTipoInversion,
  BienTipoInversion,
  BienTipoMoneda,
  BienTipoPersona,
  BienTitularInversion,
  BienUbicacionInversion,
} from '../modelos/catalogos-bienes.model';
import { MotivoBaja, Pais } from '../modelos/catalogos.model';
import {
  InversionCuenta,
  InversionCuentaSaldo,
} from '../modelos/inversion-cuenta.model';
import { MENSAJE_REGISTRO_NO_ENCONTRADO } from '../secciones.constantes';
import { validarDto } from '../validar-dto';
import {
  exigirEnCatalogo,
  exigirSiHay,
  listarMonedas,
  porTipoPersona,
} from './bienes-comunes';
import { ManejadorTabla } from './manejador-tabla.base';

// Inversiones, cuentas bancarias y otros valores (views/inversionesDeclarante): múltiple, tabla
// inversiones_cuentas con FK directa declaracion_id. La descripción depende del tipo de inversión
// (catálogo dependiente `descripcionesInversion`, el getDescripcionInversion del sistema viejo).
@Injectable()
export class InversionesManejador extends ManejadorTabla<InversionCuenta> {
  readonly clave: SeccionClave = 'inversiones';
  protected readonly clase = InversionDto;

  constructor(
    @InjectModel(InversionCuenta, 'declaranet')
    protected readonly modelo: typeof InversionCuenta,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(InversionCuentaSaldo, 'declaranet')
    private readonly saldoModel: typeof InversionCuentaSaldo,
    @InjectModel(BienTipoInversion, 'declaranet')
    private readonly tipoModel: typeof BienTipoInversion,
    @InjectModel(BienSubTipoInversion, 'declaranet')
    private readonly subTipoModel: typeof BienSubTipoInversion,
    @InjectModel(BienTitularInversion, 'declaranet')
    private readonly titularModel: typeof BienTitularInversion,
    @InjectModel(BienTipoPersona, 'declaranet')
    private readonly personaModel: typeof BienTipoPersona,
    @InjectModel(BienUbicacionInversion, 'declaranet')
    private readonly ubicacionModel: typeof BienUbicacionInversion,
    @InjectModel(Pais, 'declaranet')
    private readonly paisModel: typeof Pais,
    @InjectModel(BienTipoMoneda, 'declaranet')
    private readonly monedaModel: typeof BienTipoMoneda,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object) {
    const d = dto as InversionDto;
    await exigirEnCatalogo(
      this.tipoModel,
      d.tipoInversionId,
      'El tipo de inversión no es válido',
    );
    // La descripción debe pertenecer al tipo de inversión elegido.
    await exigirEnCatalogo(
      this.subTipoModel,
      d.descripcionTipoInversionId,
      'El fondo de inversión no pertenece al tipo de inversión',
      { tipoInversionId: d.tipoInversionId },
    );
    await exigirEnCatalogo(
      this.titularModel,
      d.titularInversionId,
      'El titular de la inversión no es válido',
    );
    await exigirSiHay(
      this.personaModel,
      d.tipoTerceroId,
      'El tipo de tercero no es válido',
    );
    await exigirEnCatalogo(
      this.ubicacionModel,
      d.ubicacionInversionId,
      'El lugar donde se localiza no es válido',
    );
    await exigirSiHay(
      this.paisModel,
      d.paisUbicacionCuentaId,
      'El país no es válido',
    );
    await exigirEnCatalogo(
      this.monedaModel,
      d.tipoMonedaId,
      'El tipo de moneda no es válido',
    );
    return {
      tipoDeInversionId: d.tipoInversionId,
      descripcionTipoInversionId: d.descripcionTipoInversionId,
      titularInversionId: d.titularInversionId,
      tipoDeTerceroId: d.tipoTerceroId ?? null,
      nombreDelTercero: porTipoPersona(
        d.tipoTerceroId,
        d.nombreTerceroFisica,
        d.nombreTerceroMoral,
      ),
      rfcTercero: porTipoPersona(
        d.tipoTerceroId,
        d.rfcTerceroFisica,
        d.rfcTerceroMoral,
      ),
      ubicacionInversionId: d.ubicacionInversionId,
      institucionRazonSocial: d.institucionRazonSocial,
      rfcTitular: d.rfcTitular ?? null,
      paisUbicacionCuentaId: d.paisUbicacionCuentaId ?? null,
      numeroCuentaPoliza: d.numeroCuentaPoliza,
      tipoDeMonedaId: d.tipoMonedaId,
      saldoALaFecha: d.saldoALaFecha,
      aclaracionesObservaciones: d.aclaracionesObservaciones ?? null,
    };
  }

  // Limpia lo que no aplica según otros campos (como el JS viejo).
  protected antesDeGuardar(valores: Record<string, unknown>) {
    const v = { ...valores };
    if (!TITULARES_INVERSION_TERCERO.includes(Number(v.titularInversionId))) {
      v.tipoDeTerceroId = null;
      v.nombreDelTercero = null;
      v.rfcTercero = null;
    }
    if (Number(v.ubicacionInversionId) === UBICACION_MEXICO) {
      v.paisUbicacionCuentaId = null;
    } else {
      v.rfcTitular = null;
      if (Number(v.ubicacionInversionId) !== UBICACION_EXTRANJERO) {
        v.paisUbicacionCuentaId = null;
      }
    }
    return v;
  }

  /**
   * Al modificar una inversión ya enviada se guarda el porcentaje de incremento o decremento del
   * saldo contra el saldo inicial (como el controlador viejo): "+N%" / "-N%" / "0%".
   */
  async actualizar(
    declaracion: Declaracion,
    registroId: number,
    body: unknown,
  ): Promise<void> {
    const fila = await this.modelo.findOne({
      where: { ...this.vigentes(declaracion), id: registroId } as WhereOptions,
    });
    if (!fila) throw new NotFoundException(MENSAJE_REGISTRO_NO_ENCONTRADO);
    const dto = await validarDto(this.clase, body);
    const columnas = this.antesDeGuardar(await this.columnas(dto));
    const porcentaje = fila.enviado
      ? {
          porcentaje: await this.calcularPorcentaje(
            fila,
            columnas.saldoALaFecha,
          ),
        }
      : {};
    await fila.update({
      ...columnas,
      ...porcentaje,
      tipoOperacionId: fila.enviado
        ? TIPO_OPERACION.MODIFICAR
        : fila.tipoOperacionId,
    } as never);
  }

  private async calcularPorcentaje(
    fila: InversionCuenta,
    nuevoSaldo: unknown,
  ): Promise<string | null> {
    // Saldo inicial: el del primer cambio de la inversión enviada (se guarda al primer cálculo).
    let guardado = await this.saldoModel.findOne({
      where: { inversionesCuentasId: fila.id },
    });
    if (!guardado) {
      guardado = await this.saldoModel.create({
        inversionesCuentasId: fila.id,
        saldo: String(fila.saldoALaFecha ?? 0),
      } as never);
    }
    const inicial = Number(guardado.saldo ?? 0);
    const actual = Number(nuevoSaldo ?? 0);
    if (inicial === 0) return actual === 0 ? '0%' : null;
    const cambio = Math.round((Math.abs(actual - inicial) * 100) / inicial);
    return `${actual < inicial ? '-' : '+'}${cambio}%`;
  }

  protected registro(f: InversionCuenta) {
    return {
      tipoInversionId: f.tipoDeInversionId,
      descripcionTipoInversionId: f.descripcionTipoInversionId,
      titularInversionId: f.titularInversionId,
      tipoTerceroId: f.tipoDeTerceroId,
      nombreTerceroFisica:
        Number(f.tipoDeTerceroId) === TIPO_PERSONA_FISICA
          ? f.nombreDelTercero
          : null,
      rfcTerceroFisica:
        Number(f.tipoDeTerceroId) === TIPO_PERSONA_FISICA ? f.rfcTercero : null,
      nombreTerceroMoral:
        Number(f.tipoDeTerceroId) === TIPO_PERSONA_MORAL
          ? f.nombreDelTercero
          : null,
      rfcTerceroMoral:
        Number(f.tipoDeTerceroId) === TIPO_PERSONA_MORAL ? f.rfcTercero : null,
      ubicacionInversionId: f.ubicacionInversionId,
      institucionRazonSocial: f.institucionRazonSocial,
      rfcTitular: f.rfcTitular,
      paisUbicacionCuentaId: f.paisUbicacionCuentaId,
      numeroCuentaPoliza: f.numeroCuentaPoliza,
      tipoMonedaId: f.tipoDeMonedaId,
      saldoALaFecha: f.saldoALaFecha,
      aclaracionesObservaciones: f.aclaracionesObservaciones,
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      tiposInversion: await listarCatalogo(this.tipoModel, 'valor'),
      titulares: await listarCatalogo(this.titularModel, 'valor'),
      tiposPersona: await listarCatalogo(this.personaModel, 'valor'),
      ubicaciones: await listarCatalogo(this.ubicacionModel, 'valor'),
      paises: await listarCatalogo(this.paisModel, 'valor'),
      monedas: await listarMonedas(this.monedaModel),
    };
  }
}
