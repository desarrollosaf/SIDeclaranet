import { BadRequestException, Injectable, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Declaracion } from '../../database/models/declaracion.model';
import { ServidorPublico } from '../../database/models/servidor-publico.model';
import { TIPO_MOVIMIENTO, TIPO_OPERACION } from '../../declaracion/constantes';
import { SeccionClave } from '../../declaracion/secciones.catalogo';
import { existeEnCatalogo, listarCatalogo } from '../catalogos';
import { DatosGeneralesDto } from '../dto/datos-generales.dto';
import {
  Nacionalidad,
  Pais,
  RegimenMatrimonial,
  Respuesta,
  SituacionPersonal,
} from '../modelos/catalogos.model';
import { DatosGeneralesDeclaracion } from '../modelos/datos-generales-declaracion.model';
import { REGIMEN_OTRO, SITUACIONES_CON_PAREJA } from '../secciones.constantes';
import { validarDto } from '../validar-dto';
import { DatosSeccion, ManejadorSeccion } from './manejador-seccion';
import { ParejaManejador } from './pareja.manejador';

// Datos generales: única, se guarda en las columnas de la propia declaración.
@Injectable()
export class DatosGeneralesManejador implements ManejadorSeccion {
  readonly clave: SeccionClave = 'datos-generales';

  constructor(
    @InjectModel(DatosGeneralesDeclaracion, 'declaranet')
    private readonly datosModel: typeof DatosGeneralesDeclaracion,
    @InjectModel(ServidorPublico)
    private readonly servidorModel: typeof ServidorPublico,
    @InjectModel(SituacionPersonal, 'declaranet')
    private readonly situacionModel: typeof SituacionPersonal,
    @InjectModel(RegimenMatrimonial, 'declaranet')
    private readonly regimenModel: typeof RegimenMatrimonial,
    @InjectModel(Pais, 'declaranet') private readonly paisModel: typeof Pais,
    @InjectModel(Nacionalidad, 'declaranet')
    private readonly nacionalidadModel: typeof Nacionalidad,
    @InjectModel(Respuesta, 'declaranet')
    private readonly respuestaModel: typeof Respuesta,
    // Opcional para poder probar el manejador sin la sección pareja.
    @Optional() private readonly pareja?: ParejaManejador,
  ) {}

  private async cargar(declaracion: Declaracion) {
    const fila = await this.datosModel.findByPk(declaracion.id);
    if (!fila) throw new BadRequestException('Declaración no encontrada');
    return fila;
  }

  async obtener(declaracion: Declaracion): Promise<DatosSeccion> {
    const [fila, servidor] = await Promise.all([
      this.cargar(declaracion),
      this.servidorModel.findByPk(declaracion.servidorPublicoId),
    ]);
    const capturada = await this.tieneDatos(declaracion, fila);
    return {
      // Sin captura previa no hay registro (el formulario arranca vacío).
      registros: capturada
        ? [
            {
              correoInstitucional: fila.correoInstitucional,
              correoPersonal: fila.correoPersonal,
              telefonoCasa: fila.telefonoCasa,
              telefonoPersonal: fila.telefonoPersonal,
              situacionPersonalId: fila.situacionPersonalId,
              regimenMatrimonialId: fila.regimenMatrimonialId,
              regimenEspecificar: fila.regimenEspecificar,
              paisId: fila.paisId,
              nacionalidadId: fila.nacionalidadId,
              respuestaId: fila.respuestaId,
              observaciones: fila.observaciones,
            },
          ]
        : [],
      catalogos: {
        situacionesPersonales: await listarCatalogo(
          this.situacionModel,
          'valor',
        ),
        regimenesMatrimoniales: await listarCatalogo(
          this.regimenModel,
          'valor',
        ),
        paises: await listarCatalogo(this.paisModel, 'valor'),
        nacionalidades: await listarCatalogo(this.nacionalidadModel, 'valor'),
        respuestas: await listarCatalogo(this.respuestaModel, 'respuesta'),
      },
      fijos: {
        nombre: servidor?.nombre ?? null,
        primerApellido: servidor?.primerApellido ?? null,
        segundoApellido: servidor?.segundoApellido ?? null,
        curp: servidor?.curp ?? null,
        rfc: servidor?.rfc ?? null,
        homoclave: servidor?.homoclave ?? null,
      },
    };
  }

  async guardar(declaracion: Declaracion, body: unknown): Promise<void> {
    const dto = await validarDto(DatosGeneralesDto, body);
    const fila = await this.cargar(declaracion);
    const conPareja = SITUACIONES_CON_PAREJA.includes(dto.situacionPersonalId);

    // Sin pareja el régimen no aplica; el régimen "otro" es el único que pide especificar.
    const regimenMatrimonialId = conPareja
      ? (dto.regimenMatrimonialId ?? null)
      : null;
    const regimenEspecificar =
      regimenMatrimonialId === REGIMEN_OTRO
        ? (dto.regimenEspecificar ?? null)
        : null;
    // La respuesta solo aplica si la declaración no es inicial.
    const requiereRespuesta = fila.tipoMovimientoId !== TIPO_MOVIMIENTO.INICIAL;
    if (requiereRespuesta && dto.respuestaId == null) {
      throw new BadRequestException('La respuesta es obligatoria');
    }
    const respuestaId = requiereRespuesta ? (dto.respuestaId ?? null) : null;

    await this.validarCatalogos(dto, regimenMatrimonialId, respuestaId);

    // Sin pareja se da de baja la sección pareja (como el sistema viejo).
    if (!conPareja) await this.pareja?.darDeBaja(declaracion);
    await fila.update({
      correoInstitucional: dto.correoInstitucional ?? null,
      correoPersonal: dto.correoPersonal,
      telefonoCasa: dto.telefonoCasa ?? null,
      telefonoPersonal: dto.telefonoPersonal,
      situacionPersonalId: dto.situacionPersonalId,
      regimenMatrimonialId,
      regimenEspecificar,
      paisId: dto.paisId,
      nacionalidadId: dto.nacionalidadId,
      respuestaId,
      observaciones: dto.observaciones ?? null,
      tipoOperacionId: this.tipoOperacion(fila),
    });
  }

  // Sin tipo todavía → agregar; ya enviada → modificar; si no, conserva el tipo.
  private tipoOperacion(fila: DatosGeneralesDeclaracion): number {
    if (fila.enviado) return TIPO_OPERACION.MODIFICAR;
    return fila.tipoOperacionId ?? TIPO_OPERACION.AGREGAR;
  }

  private async validarCatalogos(
    dto: DatosGeneralesDto,
    regimenId: number | null,
    respuestaId: number | null,
  ): Promise<void> {
    const revisiones: [boolean, string][] = [
      [
        await existeEnCatalogo(this.situacionModel, dto.situacionPersonalId),
        'La situación personal no es válida',
      ],
      [
        regimenId === null ||
          (await existeEnCatalogo(this.regimenModel, regimenId)),
        'El régimen matrimonial no es válido',
      ],
      [
        await existeEnCatalogo(this.paisModel, dto.paisId),
        'El país no es válido',
      ],
      [
        await existeEnCatalogo(this.nacionalidadModel, dto.nacionalidadId),
        'La nacionalidad no es válida',
      ],
      [
        respuestaId === null ||
          (await existeEnCatalogo(this.respuestaModel, respuestaId)),
        'La respuesta no es válida',
      ],
    ];
    const falla = revisiones.find(([ok]) => !ok);
    if (falla) throw new BadRequestException(falla[1]);
  }

  async tieneDatos(
    declaracion: Declaracion,
    fila?: DatosGeneralesDeclaracion,
  ): Promise<boolean> {
    const f = fila ?? (await this.cargar(declaracion));
    return (
      f.correoPersonal != null &&
      f.telefonoPersonal != null &&
      f.situacionPersonalId != null &&
      f.paisId != null &&
      f.nacionalidadId != null
    );
  }
}
