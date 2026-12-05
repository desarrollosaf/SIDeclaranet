import { BloqueSecciones, bloqueVacio } from './bloque';
import { AdeudosManejador } from '../manejadores/adeudos.manejador';
import { DependientesManejador } from '../manejadores/dependientes.manejador';
import { ParejaEmpleosManejador } from '../manejadores/pareja-empleos.manejador';
import { ParejaManejador } from '../manejadores/pareja.manejador';
import { PrestamoComodatoManejador } from '../manejadores/prestamo-comodato.manejador';
import {
  AdeudoPasivo,
  AdeudoPasivoCuentaSaldo,
} from '../modelos/adeudos.model';
import {
  PersonasAmbitoPublico,
  PersonasAmbitoSector,
  PersonasExtranjero,
  PersonasLugarDondeReside,
  PersonasLugarUbicacion,
  PersonasNivelOrdenGobierno,
  PersonasParentescoRelacion,
  PersonasRegimenFiscal,
  PersonasRelacionConDeclarante,
  PersonasRelacionTransmisor,
  PersonasSector,
  PersonasTipoAdeudo,
  PersonasTipoBienEnajenacion,
  PersonasTipoInmueble,
  PersonasTipoMoneda,
  PersonasTipoPersona,
  PersonasTipoVehiculo,
  PersonasTitularInversion,
} from '../modelos/catalogos-personas.model';
import { DependienteEconomico } from '../modelos/dependientes.model';
import { ExperienciaLaboralPersona } from '../modelos/pareja-empleo.model';
import { DatosPareja } from '../modelos/pareja.model';
import {
  PrestamoComodato,
  PrestamoInmueble,
  PrestamoVehiculo,
} from '../modelos/prestamo-comodato.model';

// Bloque "personas": pareja (con sus empleos), dependientes económicos, adeudos y pasivos,
// y préstamo o comodato por terceros. Domicilio y catálogos básicos ya están en el módulo.
export const BLOQUE_PERSONAS: BloqueSecciones = {
  ...bloqueVacio(),
  modelos: [
    DatosPareja,
    ExperienciaLaboralPersona,
    DependienteEconomico,
    AdeudoPasivo,
    AdeudoPasivoCuentaSaldo,
    PrestamoComodato,
    PrestamoInmueble,
    PrestamoVehiculo,
    PersonasRelacionConDeclarante,
    PersonasExtranjero,
    PersonasLugarDondeReside,
    PersonasAmbitoSector,
    PersonasRegimenFiscal,
    PersonasSector,
    PersonasNivelOrdenGobierno,
    PersonasAmbitoPublico,
    PersonasParentescoRelacion,
    PersonasRelacionTransmisor,
    PersonasTitularInversion,
    PersonasTipoAdeudo,
    PersonasTipoPersona,
    PersonasTipoMoneda,
    PersonasLugarUbicacion,
    PersonasTipoBienEnajenacion,
    PersonasTipoVehiculo,
    PersonasTipoInmueble,
  ],
  manejadores: [
    ParejaManejador,
    DependientesManejador,
    AdeudosManejador,
    PrestamoComodatoManejador,
  ],
  sublistas: [ParejaEmpleosManejador],
};
