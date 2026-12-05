import { BeneficiosPrivadosManejador } from '../manejadores/beneficios-privados.manejador';
import { DonativosManejador } from '../manejadores/donativos.manejador';
import { FideicomisosManejador } from '../manejadores/fideicomisos.manejador';
import { InteresesPersonalesManejador } from '../manejadores/intereses-personales.manejador';
import { ParticipacionAsociacionesManejador } from '../manejadores/participacion-asociaciones.manejador';
import { ViajesManejador } from '../manejadores/viajes.manejador';
import { ActividadLaboralInteres } from '../modelos/actividad-laboral-interes.model';
import { BeneficioPrivado } from '../modelos/beneficios-privados.model';
import * as catalogos from '../modelos/catalogos-intereses-b.model';
import { Donativo } from '../modelos/donativos.model';
import { Fideicomiso } from '../modelos/fideicomisos.model';
import { InteresPersonal } from '../modelos/intereses-personales.model';
import { ParticipacionAsociacion } from '../modelos/participacion-asociaciones.model';
import { Viaje } from '../modelos/viajes.model';
import { BloqueSecciones, bloqueVacio } from './bloque';

// Beneficios privados, fideicomisos, donativos, intereses personales, participación en
// asociaciones y viajes (declaración de intereses).
export const BLOQUE_INTERESES_B: BloqueSecciones = {
  ...bloqueVacio(),
  modelos: [
    BeneficioPrivado,
    Fideicomiso,
    Donativo,
    InteresPersonal,
    ActividadLaboralInteres,
    ParticipacionAsociacion,
    Viaje,
    ...Object.values(catalogos),
  ],
  manejadores: [
    BeneficiosPrivadosManejador,
    FideicomisosManejador,
    DonativosManejador,
    InteresesPersonalesManejador,
    ParticipacionAsociacionesManejador,
    ViajesManejador,
  ],
};
