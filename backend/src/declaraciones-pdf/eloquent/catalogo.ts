import { CATALOGO as GENERADO } from './catalogo.generado';
import type { ModeloMeta, RelacionMeta } from './tipos';

/**
 * Relaciones que las vistas del sistema anterior usaban pero que sus modelos no
 * definían (o definían con otra llave), por lo que salían siempre en blanco. Aquí
 * apuntan a la tabla y columna reales. El resto del catálogo es el generado de los
 * modelos Eloquent.
 */
const CORRECCIONES: Record<string, RelacionMeta[]> = {
  // Aclaraciones de "Datos generales" y "Domicilio": se guardan con su propio tipo.
  Declaracion: [
    {
      nombre: 'aclaraciones',
      tipo: 'morphOne',
      destino: 'Aclaraciones',
      claveLocal: 'id',
      claveDestino: 'aclaracionable_id',
      tipoColumna: 'aclaracionable_type',
      tipoValor: 'App\\Declaracion',
    },
    // Hay declaraciones con varios acuses fiscales: vale el más reciente.
    {
      nombre: 'documentosat',
      tipo: 'hasOne',
      destino: 'DocumentoSat',
      claveLocal: 'id',
      claveDestino: 'declaracion_id',
      ultima: true,
    },
  ],
  Domicilio: [
    {
      nombre: 'aclaraciones',
      tipo: 'morphOne',
      destino: 'Aclaraciones',
      claveLocal: 'id',
      claveDestino: 'aclaracionable_id',
      tipoColumna: 'aclaracionable_type',
      tipoValor: 'App\\Domicilio',
    },
  ],
  // "¿Cuenta con otro empleo, cargo o comisión?": su experiencia laboral cuelga del empleo.
  DatoEmpleoDeclarante: [
    {
      nombre: 'experiencia_laboral',
      tipo: 'morphOne',
      destino: 'ExperienciaLaboral',
      claveLocal: 'id',
      claveDestino: 'experienciable_id',
      tipoColumna: 'experienciable_type',
      tipoValor: 'App\\DatoEmpleoDeclarante',
    },
  ],
  DatoCurricular: [
    {
      nombre: 'LugarUbicacionInstitucion',
      tipo: 'belongsTo',
      destino: 'LugarUbicacion',
      claveLocal: 'lugar_ubicacion_id',
      claveDestino: 'id',
    },
  ],
  // DatosPareja::respuesta() del viejo (belongsTo Respuesta por respuesta_dependiente_id): la
  // vista la lee en «¿Es dependiente económico?». El generador no la incluyó.
  DatosPareja: [
    {
      nombre: 'respuesta',
      tipo: 'belongsTo',
      destino: 'Respuesta',
      claveLocal: 'respuesta_dependiente_id',
      claveDestino: 'id',
    },
  ],
  DependienteEconomico: [
    {
      nombre: 'relacionDeclarante',
      tipo: 'belongsTo',
      destino: 'RelacionTransmisor',
      claveLocal: 'relacion_transmisor_id',
      claveDestino: 'id',
    },
  ],
  ExperienciaLaboral: [
    {
      nombre: 'regimen_fiscal',
      tipo: 'belongsTo',
      destino: 'regimenFiscal',
      claveLocal: 'regimen_fiscal_id',
      claveDestino: 'id',
    },
    // Domicilio del «otro empleo, cargo o comisión» (ExperienciaLaboral::domicilio del viejo): el
    // generador no lo incluyó y la calle, la colonia y el municipio salían vacíos.
    {
      nombre: 'domicilio',
      tipo: 'morphOne',
      destino: 'Domicilio',
      claveLocal: 'id',
      claveDestino: 'domiciliable_id',
      tipoColumna: 'domiciliable_type',
      tipoValor: 'App\\ExperienciaLaboral',
    },
  ],
  // Persona física o moral del otorgante (BeneficioPrivado::RegimenFiscal del viejo): el generador
  // la buscaba con el tipo de beneficio y salía otra.
  BeneficioPrivado: [
    {
      nombre: 'RegimenFiscal',
      tipo: 'belongsTo',
      destino: 'regimenFiscal',
      claveLocal: 'otorgante_id',
      claveDestino: 'id',
    },
  ],
  // Motivo de la baja de un vehículo (Vehiculo::tipoBaja del Declaranet, fila "Estado: Baja").
  Vehiculo: [
    {
      nombre: 'tipoBaja',
      tipo: 'belongsTo',
      destino: 'motivoBaja',
      claveLocal: 'motivo_bajas_id',
      claveDestino: 'id',
    },
  ],
  // El formulario guarda ids de tipo_instituciones (no de instituciones_participaciones, que usaba
  // la relación vieja y mostraba otro texto): el PDF lee el mismo catálogo que el formulario.
  ParticipacionDeclaracion: [
    {
      nombre: 'institucion',
      tipo: 'belongsTo',
      destino: 'tipoInstitucion',
      claveLocal: 'institucion_participacion_id',
      claveDestino: 'id',
    },
    {
      nombre: 'aclaracionesDecl',
      tipo: 'morphOne',
      destino: 'Aclaraciones',
      claveLocal: 'id',
      claveDestino: 'aclaracionable_id',
      tipoColumna: 'aclaracionable_type',
      tipoValor: 'App\\ParticipacionDeclaracion',
    },
  ],
  // El formulario ofrece tipo_relaciones, el mismo catálogo que leía el PDF viejo.
  Representacion: [
    {
      nombre: 'titular',
      tipo: 'belongsTo',
      destino: 'tipoRelacion',
      claveLocal: 'titular_id',
      claveDestino: 'id',
    },
  ],
};

function aplicar(): Record<string, ModeloMeta> {
  const catalogo = structuredClone(GENERADO);
  // App\Respuesta no declara conexión: en el viejo lee la base por defecto (declaranet-v2,
  // «Sí»/«No»), no cddiputados (que tiene «Si» sin acento).
  catalogo.Respuesta.conexion = 'declaranet';
  // El viejo imprime «MODIFICACIÓN» y «CONCLUSIÓN», con acento, como están en declaranet.
  catalogo.TipoMovimientoMCG.conexion = 'declaranet';
  for (const [clase, relaciones] of Object.entries(CORRECCIONES)) {
    for (const rel of relaciones) {
      catalogo[clase].relaciones[rel.nombre.toLowerCase()] = rel;
    }
  }
  return catalogo;
}

export const CATALOGO: Record<string, ModeloMeta> = aplicar();
