import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, existeEnCatalogo, listarCatalogo } from '../catalogos';
import { DomicilioDto } from '../dto/domicilio.dto';
import { Entidad, Municipio } from '../modelos/catalogos.model';
import { Domicilio } from '../modelos/domicilio.model';
import { DOMICILIABLE_DECLARACION } from '../secciones.constantes';
import { ManejadorTabla } from './manejador-tabla.base';

// Domicilio del declarante: único, en la tabla polimórfica domicilios.
@Injectable()
export class DomicilioManejador extends ManejadorTabla<Domicilio> {
  readonly clave: SeccionClave = 'domicilio';
  protected readonly clase = DomicilioDto;

  constructor(
    @InjectModel(Domicilio, 'declaranet')
    protected readonly modelo: typeof Domicilio,
    @InjectModel(Entidad, 'declaranet')
    private readonly entidadModel: typeof Entidad,
    @InjectModel(Municipio, 'declaranet')
    private readonly municipioModel: typeof Municipio,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return {
      domiciliableId: declaracion.id,
      domiciliableType: DOMICILIABLE_DECLARACION,
    };
  }

  protected async columnas(dto: object) {
    const d = dto as DomicilioDto;
    if (!(await existeEnCatalogo(this.entidadModel, d.entidadId))) {
      throw new BadRequestException('La entidad federativa no es válida');
    }
    // El municipio debe pertenecer a la entidad elegida.
    if (
      !(await existeEnCatalogo(this.municipioModel, d.municipioId, {
        entidadId: d.entidadId,
      }))
    ) {
      throw new BadRequestException(
        'El municipio o alcaldía no pertenece a la entidad federativa',
      );
    }
    // pais_id, pais, entidad y municipio (texto) no se llenan: el formulario viejo tampoco.
    return {
      calle: d.calle,
      numExt: d.numExt,
      numInt: d.numInt ?? null,
      entidadId: d.entidadId,
      municipioId: d.municipioId,
      colonia: d.colonia,
      codigoPostal: d.codigoPostal ?? null,
      observaciones: d.observaciones ?? null,
    };
  }

  protected registro(f: Domicilio) {
    return {
      calle: f.calle,
      numExt: f.numExt,
      numInt: f.numInt,
      entidadId: f.entidadId,
      municipioId: f.municipioId,
      colonia: f.colonia,
      codigoPostal: f.codigoPostal,
      observaciones: f.observaciones,
    };
  }

  protected async catalogos(filas: Domicilio[]): Promise<Catalogos> {
    const entidadId = filas[0]?.entidadId;
    return {
      entidades: await listarCatalogo(this.entidadModel, 'entidad'),
      // Municipios de la entidad guardada, para precargar el select.
      municipios: entidadId
        ? await listarCatalogo(this.municipioModel, 'municipio', 'nombre', {
            entidadId,
          })
        : [],
    };
  }
}
