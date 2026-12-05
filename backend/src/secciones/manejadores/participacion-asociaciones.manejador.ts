import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { Catalogos, listarCatalogo } from '../catalogos';
import { esFechaFutura } from '../dto/intereses-b.comun';
import { ParticipacionAsociacionDto } from '../dto/participacion-asociaciones.dto';
import {
  TipoColaboracionIb,
  TipoInstitucionIb,
  TipoOrganizacionIb,
  TipoParticipacionIb,
  TipoTitularDonativoIb,
} from '../modelos/catalogos-intereses-b.model';
import { MotivoBaja } from '../modelos/catalogos.model';
import { ParticipacionAsociacion } from '../modelos/participacion-asociaciones.model';
import { exigirCatalogo, unir } from './intereses-b.comun';
import { ManejadorTabla } from './manejador-tabla.base';

// Participación en asociaciones (múltiple): tabla participacion_declaraciones. Esa tabla no
// tiene deleted_at (el sistema viejo borra de verdad un registro no enviado).
// Decisión P5: el select «Institución en la que participa» lista tipo_instituciones (como el formulario
// viejo, cuyos registros ya guardan esos ids); el PDF nuevo lee ese mismo catálogo (eloquent/catalogo.ts).
@Injectable()
export class ParticipacionAsociacionesManejador extends ManejadorTabla<ParticipacionAsociacion> {
  readonly clave: SeccionClave = 'participacion-asociaciones';
  protected readonly clase = ParticipacionAsociacionDto;

  constructor(
    @InjectModel(ParticipacionAsociacion, 'declaranet')
    protected readonly modelo: typeof ParticipacionAsociacion,
    @InjectModel(MotivoBaja, 'declaranet')
    protected readonly motivoBajaModel: typeof MotivoBaja,
    @InjectModel(TipoTitularDonativoIb, 'declaranet')
    private readonly titularModel: typeof TipoTitularDonativoIb,
    @InjectModel(TipoInstitucionIb, 'declaranet')
    private readonly institucionModel: typeof TipoInstitucionIb,
    @InjectModel(TipoParticipacionIb, 'declaranet')
    private readonly vinculoModel: typeof TipoParticipacionIb,
    @InjectModel(TipoOrganizacionIb, 'declaranet')
    private readonly organizacionModel: typeof TipoOrganizacionIb,
    @InjectModel(TipoColaboracionIb, 'declaranet')
    private readonly colaboracionModel: typeof TipoColaboracionIb,
  ) {
    super();
  }

  protected filtro(declaracion: Declaracion) {
    return { declaracionId: declaracion.id };
  }

  protected async columnas(dto: object) {
    const d = dto as ParticipacionAsociacionDto;
    if (esFechaFutura(d.fechaNacimiento)) {
      throw new BadRequestException(
        'La fecha de nacimiento no puede ser posterior a hoy',
      );
    }
    await exigirCatalogo(
      this.titularModel,
      d.tipoTitularDonativoId,
      'El titular de la participación económica no es válido',
    );
    await exigirCatalogo(
      this.institucionModel,
      d.institucionParticipacionId,
      'La institución en la que participa no es válida',
    );
    await exigirCatalogo(
      this.vinculoModel,
      d.tipoParticipacionId,
      'La naturaleza del vínculo no es válida',
    );
    await exigirCatalogo(
      this.organizacionModel,
      d.tipoOrganizacionId,
      'El tipo de persona jurídica colectiva no es válido',
    );
    await exigirCatalogo(
      this.colaboracionModel,
      d.tipoColaboracionId,
      'El tipo de colaboración no es válido',
    );
    return {
      nombre: d.nombre,
      primerApellido: d.primerApellido,
      segundoApellido: d.segundoApellido ?? null,
      fechaNacimiento: d.fechaNacimiento,
      rfc: d.rfc,
      tipoTitularDonativoId: d.tipoTitularDonativoId,
      institucionParticipacionId: d.institucionParticipacionId,
      tipoParticipacionId: d.tipoParticipacionId,
      frecuenciaAnual: d.frecuenciaAnual,
      tipoOrganizacionId: d.tipoOrganizacionId,
      tipoColaboracionId: d.tipoColaboracionId,
      observaciones: d.observaciones ?? null,
    };
  }

  protected registro(f: ParticipacionAsociacion) {
    return {
      nombre: f.nombre,
      primerApellido: f.primerApellido,
      segundoApellido: f.segundoApellido,
      fechaNacimiento: f.fechaNacimiento,
      rfc: f.rfc,
      tipoTitularDonativoId: f.tipoTitularDonativoId,
      institucionParticipacionId: f.institucionParticipacionId,
      tipoParticipacionId: f.tipoParticipacionId,
      frecuenciaAnual: f.frecuenciaAnual,
      tipoOrganizacionId: f.tipoOrganizacionId,
      tipoColaboracionId: f.tipoColaboracionId,
      observaciones: f.observaciones,
      // Para la lista (nombre completo como el index viejo).
      nombreCompleto: unir(f.nombre, f.primerApellido, f.segundoApellido),
    };
  }

  protected async catalogos(): Promise<Catalogos> {
    return {
      titulares: await listarCatalogo(this.titularModel, 'valor'),
      instituciones: await listarCatalogo(this.institucionModel, 'valor'),
      vinculos: await listarCatalogo(this.vinculoModel, 'valor'),
      organizaciones: await listarCatalogo(this.organizacionModel, 'nombre'),
      colaboraciones: await listarCatalogo(
        this.colaboracionModel,
        'tipoColaboracion',
      ),
    };
  }
}
