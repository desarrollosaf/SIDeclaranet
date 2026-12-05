import { CATALOGOS_PATRIMONIAL } from '../modelos/catalogos-patrimonial.model';
import { DatoCurricular } from '../modelos/datos-curriculares.model';
import { DatoEmpleo } from '../modelos/empleo.model';
import { ExperienciaLaboral } from '../modelos/experiencia-laboral.model';
import { FueServidorPublico } from '../modelos/fue-servidor-publico.model';
import { IngresoNeto } from '../modelos/ingresos.model';
import { DatosCurricularesManejador } from '../manejadores/datos-curriculares.manejador';
import { EmpleoManejador } from '../manejadores/empleo.manejador';
import { ExperienciaLaboralManejador } from '../manejadores/experiencia-laboral.manejador';
import { FueServidorPublicoManejador } from '../manejadores/fue-servidor-publico.manejador';
import { IngresosManejador } from '../manejadores/ingresos.manejador';
import { BloqueSecciones, bloqueVacio } from './bloque';

// Bloque patrimonial: datos curriculares, empleo, experiencia laboral, ingresos y
// "¿fue servidor público?". El municipio dependiente usa el catálogo `municipios` del módulo.
export const BLOQUE_PATRIMONIAL: BloqueSecciones = {
  ...bloqueVacio(),
  modelos: [
    ...CATALOGOS_PATRIMONIAL,
    DatoCurricular,
    DatoEmpleo,
    ExperienciaLaboral,
    IngresoNeto,
    FueServidorPublico,
  ],
  manejadores: [
    DatosCurricularesManejador,
    EmpleoManejador,
    ExperienciaLaboralManejador,
    IngresosManejador,
    FueServidorPublicoManejador,
  ],
};
