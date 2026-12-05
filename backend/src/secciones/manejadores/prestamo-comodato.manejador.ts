import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WhereOptions } from 'sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import {
  BIEN_INMUEBLE,
  BIEN_VEHICULO,
  PrestamoComodatoDto,
  RELACION_OTRO,
  TIPO_INMUEBLE_OTRO,
  TIPO_VEHICULO_OTRO,
} from '../dto/prestamo-comodato.dto';
import { Entidad, Municipio, MotivoBaja } from '../modelos/catalogos.model';
import {
  PersonasLugarDondeReside,
  PersonasLugarUbicacion,
  PersonasRegimenFiscal,
  PersonasRelacionTransmisor,
  PersonasTipoBienEnajenacion,
  PersonasTipoInmueble,
  PersonasTipoVehiculo,
} from '../modelos/catalogos-personas.model';
import { Domicilio } from '../modelos/domicilio.model';
import {
  PrestamoComodato,
  PrestamoInmueble,
  PrestamoVehiculo,
} from '../modelos/prestamo-comodato.model';
import {
  columnasDomicilio,
  domiciliosDe,
  exigirEnCatalogo,
  LUGAR_EXTRANJERO,
  LUGAR_MEXICO,
  ManejadorConHijos,
  registroDomicilio,
  REGIMEN_FISICA,
  sincronizarDomicilio,
  TIPO_MORPH,
  validarDomicilioMexico,
} from './personas-comunes';
import { TIPO_OPERACION } from '../../declaracion/constantes';

// Préstamo o comodato por terceros: sección múltiple. Según el bien cuelga un inmueble (con su
// domicilio) o un vehículo, en las mismas tablas que el sistema viejo.
@Injectable()
export class PrestamoComodatoManejador extends ManejadorConHijos<PrestamoComodato> {
  readonly clave: SeccionClave = 'prestamo-comodato';
  protected readonly clase = PrestamoComodatoDto;

  constructor(
    @InjectModel(PrestamoComodato, 'declaranet')
    protected readonly modelo: typeof PrestamoComodato,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(PrestamoInmueble, 'declaranet')
    private readonly inmuebleModel: typeof PrestamoInmueble,
    @InjectModel(PrestamoVehiculo, 'declaranet')
    private readonly vehiculoModel: typeof PrestamoVehiculo,
    @InjectModel(Domicilio, 'declaranet')
    private readonly domicilioModel: typeof Domicilio,
    @InjectModel(PersonasTipoBienEnajenacion, 'declaranet')
    private readonly tipoBienModel: typeof PersonasTipoBienEnajenacion,
    @InjectModel(PersonasTipoInmueble, 'declaranet')
    private readonly tipoInmuebleModel: typeof PersonasTipoInmueble,
    @InjectModel(PersonasTipoVehiculo, 'declaranet')
    private readonly tipoVehiculoModel: typeof PersonasTipoVehiculo,
    @InjectModel(PersonasLugarUbicacion, 'declaranet')
    private readonly ubicacionModel: typeof PersonasLugarUbicacion,
    @InjectModel(PersonasLugarDondeReside, 'declaranet')
    private readonly lugarRegistroModel: typeof PersonasLugarDondeReside,
    @InjectModel(PersonasRegimenFiscal, 'declaranet')
    private readonly regimenModel: typeof PersonasRegimenFiscal,
    @InjectModel(PersonasRelacionTransmisor, 'declaranet')
    private readonly relacionModel: typeof PersonasRelacionTransmisor,
    @InjectModel(Entidad, 'declaranet')
    private readonly entidadModel: typeof Entidad,
    @InjectModel(Municipio, 'declaranet')
    private readonly municipioModel: typeof Municipio,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object) {
    const d = dto as PrestamoComodatoDto;
    // El formulario viejo solo ofrecía inmueble (2) y vehículo (3): el mueble (1) se excluye.
    if (d.tipoBienId !== BIEN_INMUEBLE && d.tipoBienId !== BIEN_VEHICULO) {
      throw new BadRequestException('El tipo de bien no es válido');
    }
    await exigirEnCatalogo(
      this.tipoBienModel,
      d.tipoBienId,
      'El tipo de bien no es válido',
    );
    if (d.tipoBienId === BIEN_INMUEBLE) await this.validarInmueble(d);
    else await this.validarVehiculo(d);
    return {
      tipoBienId: d.tipoBienId,
      observaciones: d.observaciones ?? null,
    };
  }

  private async validarInmueble(d: PrestamoComodatoDto): Promise<void> {
    await exigirEnCatalogo(
      this.tipoInmuebleModel,
      d.tipoInmuebleId,
      'El tipo de inmueble no es válido',
    );
    await exigirEnCatalogo(
      this.ubicacionModel,
      d.ubicacionInmuebleId,
      'La ubicación del inmueble no es válida',
    );
    await validarDomicilioMexico(d, this.entidadModel, this.municipioModel);
  }

  private async validarVehiculo(d: PrestamoComodatoDto): Promise<void> {
    await exigirEnCatalogo(
      this.tipoVehiculoModel,
      d.tipoVehiculoId,
      'El tipo de vehículo no es válido',
    );
    await exigirEnCatalogo(
      this.lugarRegistroModel,
      d.lugarRegistro,
      'El lugar de registro no es válido',
    );
    if (
      d.lugarRegistro !== LUGAR_MEXICO &&
      d.lugarRegistro !== LUGAR_EXTRANJERO
    ) {
      throw new BadRequestException('El lugar de registro no es válido');
    }
    await exigirEnCatalogo(
      this.entidadModel,
      d.entidadesId,
      'La entidad federativa no es válida',
    );
    await exigirEnCatalogo(
      this.regimenModel,
      d.tipoDePersona,
      'El tipo de dueño o titular no es válido',
    );
    await exigirEnCatalogo(
      this.relacionModel,
      d.relacionDuenoTitularId,
      'La relación con el dueño o titular no es válida',
    );
    // El año del vehículo: hasta el año siguiente (como el máximo del formulario viejo).
    if (d.vAno != null && d.vAno > new Date().getFullYear() + 1) {
      throw new BadRequestException('El año del vehículo no es válido');
    }
  }

  protected async guardarHijos(
    _declaracion: Declaracion,
    fila: PrestamoComodato,
    dto: object,
  ) {
    const d = dto as PrestamoComodatoDto;
    const donde = (campoId: string, campoTipo: string) =>
      ({
        [campoId]: fila.id,
        [campoTipo]: TIPO_MORPH.PRESTAMO,
      }) as WhereOptions;
    const inmueble = await this.inmuebleModel.findOne({
      where: donde('inmuebleableId', 'inmuebleableType'),
    });
    const vehiculo = await this.vehiculoModel.findOne({
      where: donde('vehiculosableId', 'vehiculosableType'),
    });

    if (d.tipoBienId === BIEN_INMUEBLE) {
      // Cambió de vehículo a inmueble: el vehículo se borra (el viejo también).
      if (vehiculo) await vehiculo.destroy({ force: true });
      const columnas = {
        tipoInmuebleId: d.tipoInmuebleId ?? null,
        tipoInmueble:
          d.tipoInmuebleId === TIPO_INMUEBLE_OTRO
            ? (d.tipoInmueble ?? null)
            : null,
        ubicacionInmuebleId: d.ubicacionInmuebleId ?? null,
      };
      const guardado = inmueble
        ? await inmueble.update(columnas)
        : await this.inmuebleModel.create({
            ...columnas,
            inmuebleableId: fila.id,
            inmuebleableType: TIPO_MORPH.PRESTAMO,
            tipoOperacionId: TIPO_OPERACION.AGREGAR,
          } as never);
      await sincronizarDomicilio(
        this.domicilioModel,
        TIPO_MORPH.INMUEBLE,
        guardado.id,
        columnasDomicilio(d),
      );
      return;
    }

    // Vehículo: si antes era inmueble se borran el inmueble y su domicilio.
    if (inmueble) {
      await sincronizarDomicilio(
        this.domicilioModel,
        TIPO_MORPH.INMUEBLE,
        inmueble.id,
        null,
      );
      await inmueble.destroy({ force: true });
    }
    const fisica = d.tipoDePersona === REGIMEN_FISICA;
    const mexico = d.lugarRegistro === LUGAR_MEXICO;
    const columnas = {
      tipoVehiculoId: d.tipoVehiculoId ?? 0,
      otroVehiculo:
        d.tipoVehiculoId === TIPO_VEHICULO_OTRO
          ? (d.otroVehiculo ?? null)
          : null,
      vMarca: d.vMarca ?? null,
      vModelo: d.vModelo ?? null,
      vAno: d.vAno ?? null,
      vNumSerie: d.vNumSerie ?? null,
      lugarRegistro: d.lugarRegistro ?? 0,
      entidadesId: mexico ? (d.entidadesId ?? null) : null,
      pais: mexico ? null : (d.vehiculoPais ?? null),
      tipoDePersona: d.tipoDePersona ?? 0,
      vNombreFisica: fisica ? (d.vNombreFisica ?? null) : null,
      vRfcFisica: fisica ? (d.vRfcFisica ?? null) : null,
      vNombreMoral: fisica ? null : (d.vNombreMoral ?? null),
      vRfcMoral: fisica ? null : (d.vRfcMoral ?? null),
      relacionDuenoTitularId: d.relacionDuenoTitularId ?? null,
      especifiqueRelacionTitular:
        d.relacionDuenoTitularId === RELACION_OTRO
          ? (d.especifiqueRelacionTitular ?? null)
          : null,
    };
    if (vehiculo) await vehiculo.update(columnas);
    else {
      await this.vehiculoModel.create({
        ...columnas,
        vehiculosableId: fila.id,
        vehiculosableType: TIPO_MORPH.PRESTAMO,
      } as never);
    }
  }

  protected async camposHijos(
    _declaracion: Declaracion,
    filas: PrestamoComodato[],
  ) {
    const ids = filas.map((f) => f.id);
    const inmuebles = await this.inmuebleModel.findAll({
      where: {
        inmuebleableType: TIPO_MORPH.PRESTAMO,
        inmuebleableId: ids,
      } as WhereOptions,
    });
    const vehiculos = await this.vehiculoModel.findAll({
      where: {
        vehiculosableType: TIPO_MORPH.PRESTAMO,
        vehiculosableId: ids,
      } as WhereOptions,
    });
    const domicilios = await domiciliosDe(
      this.domicilioModel,
      TIPO_MORPH.INMUEBLE,
      inmuebles.map((i) => i.id),
    );
    const salida = new Map<number, Record<string, unknown>>();
    for (const f of filas) {
      const i = inmuebles.find((x) => Number(x.inmuebleableId) === f.id);
      const v = vehiculos.find((x) => Number(x.vehiculosableId) === f.id);
      const dom = i ? domicilios.get(i.id) : undefined;
      const ubicacion = i?.ubicacionInmuebleId ?? null;
      salida.set(f.id, {
        tipoInmuebleId: i?.tipoInmuebleId ?? null,
        tipoInmueble: i?.tipoInmueble ?? null,
        ubicacionInmuebleId: ubicacion,
        ...registroDomicilio(dom, ubicacion),
        tipoVehiculoId: v?.tipoVehiculoId ?? null,
        otroVehiculo: v?.otroVehiculo ?? null,
        vMarca: v?.vMarca ?? null,
        vModelo: v?.vModelo ?? null,
        vAno: v?.vAno ?? null,
        vNumSerie: v?.vNumSerie ?? null,
        lugarRegistro: v?.lugarRegistro ?? null,
        entidadesId: v?.entidadesId ?? null,
        vehiculoPais: v?.pais ?? null,
        tipoDePersona: v?.tipoDePersona ?? null,
        vNombreFisica: v?.vNombreFisica ?? null,
        vRfcFisica: v?.vRfcFisica ?? null,
        vNombreMoral: v?.vNombreMoral ?? null,
        vRfcMoral: v?.vRfcMoral ?? null,
        relacionDuenoTitularId: v?.relacionDuenoTitularId ?? null,
        especifiqueRelacionTitular: v?.especifiqueRelacionTitular ?? null,
        // Columna "Información adicional" de la lista (como la tabla del viejo).
        descripcion: v
          ? `MARCA: ${v.vMarca ?? ''} MODELO: ${v.vModelo ?? ''} AÑO: ${v.vAno ?? ''} SERIE: ${v.vNumSerie ?? ''}`
          : dom
            ? `CALLE: ${dom.calle ?? ''} NÚM. EXT.: ${dom.numExt ?? ''} COLONIA / LOCALIDAD: ${dom.colonia ?? ''}`
            : '',
      });
    }
    return salida;
  }

  protected registro(f: PrestamoComodato) {
    return { tipoBienId: f.tipoBienId, observaciones: f.observaciones };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      // Solo inmueble y vehículo: el mueble (1) no se ofrece en este apartado.
      tiposBien: (await listarCatalogo(this.tipoBienModel, 'valor')).filter(
        (t) => t.id !== 1,
      ),
      tiposInmueble: await listarCatalogo(this.tipoInmuebleModel, 'valor'),
      tiposVehiculo: await listarCatalogo(this.tipoVehiculoModel, 'valor'),
      ubicaciones: await listarCatalogo(this.ubicacionModel, 'valor'),
      // Dónde está registrado el vehículo: México o extranjero (sin "se desconoce").
      lugaresRegistro: (
        await listarCatalogo(this.lugarRegistroModel, 'valor')
      ).filter((l) => l.id !== 3),
      regimenesFiscales: await listarCatalogo(this.regimenModel, 'valor'),
      relaciones: await listarCatalogo(this.relacionModel, 'valor'),
      entidades: await listarCatalogo(this.entidadModel, 'entidad'),
    };
  }
}
