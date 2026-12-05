import { ApoyosPublicosManejador } from '../manejadores/apoyos-publicos.manejador';
import { ClientesPrincipalesManejador } from '../manejadores/clientes-principales.manejador';
import { ParticipacionEmpresasManejador } from '../manejadores/participacion-empresas.manejador';
import { RepresentacionManejador } from '../manejadores/representacion.manejador';
import { TomaDecisionesManejador } from '../manejadores/toma-decisiones.manejador';
import { ApoyoBeneficio } from '../modelos/apoyos-publicos.model';
import {
  FormaRecepcionIa,
  LugarDondeResideIa,
  LugarUbicacionIa,
  NivelGobiernoIa,
  ParentescoRelacionIa,
  RegimenFiscalIa,
  RelacionTransmisorIa,
  SectorIa,
  TipoApoyoIa,
  TipoInstitucionIa,
  TipoModalidadIa,
  TipoMonedaIa,
  TipoParticipacionIa,
  TipoRelacionIa,
  TipoRepresentacionIa,
  TipoSociedadIa,
} from '../modelos/catalogos-intereses-a.model';
import { Cliente } from '../modelos/clientes-principales.model';
import { ParticipacionEmpresa } from '../modelos/participacion-empresas.model';
import { Representacion } from '../modelos/representacion.model';
import { ParticipacionDecision } from '../modelos/toma-decisiones.model';
import { BloqueSecciones, bloqueVacio } from './bloque';

// Intereses (bloque A): participación en empresas, toma de decisiones, apoyos públicos,
// representación y clientes principales.
export const BLOQUE_INTERESES_A: BloqueSecciones = {
  ...bloqueVacio(),
  modelos: [
    ParticipacionEmpresa,
    ParticipacionDecision,
    ApoyoBeneficio,
    Representacion,
    Cliente,
    RelacionTransmisorIa,
    TipoParticipacionIa,
    LugarUbicacionIa,
    SectorIa,
    TipoSociedadIa,
    TipoModalidadIa,
    TipoRelacionIa,
    TipoInstitucionIa,
    ParentescoRelacionIa,
    NivelGobiernoIa,
    TipoApoyoIa,
    FormaRecepcionIa,
    TipoMonedaIa,
    TipoRepresentacionIa,
    RegimenFiscalIa,
    LugarDondeResideIa,
  ],
  manejadores: [
    ParticipacionEmpresasManejador,
    TomaDecisionesManejador,
    ApoyosPublicosManejador,
    RepresentacionManejador,
    ClientesPrincipalesManejador,
  ],
};
