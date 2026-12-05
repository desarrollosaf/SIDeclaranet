import { BienesInmueblesManejador } from '../manejadores/bienes-inmuebles.manejador';
import { BienesMueblesManejador } from '../manejadores/bienes-muebles.manejador';
import { InversionesManejador } from '../manejadores/inversiones.manejador';
import { VehiculosManejador } from '../manejadores/vehiculos.manejador';
import { BienInmueble } from '../modelos/bien-inmueble.model';
import { BienMueble } from '../modelos/bien-mueble.model';
import {
  BienSubTipoInversion,
  CATALOGOS_BIENES,
} from '../modelos/catalogos-bienes.model';
import {
  InversionCuenta,
  InversionCuentaSaldo,
} from '../modelos/inversion-cuenta.model';
import { Vehiculo } from '../modelos/vehiculo.model';
import { BloqueSecciones } from './bloque';

// Bienes: bienes-inmuebles, vehiculos, bienes-muebles e inversiones. Los municipios del domicilio de
// los inmuebles usan el catálogo dependiente `municipios` que ya registra el módulo.
export const BLOQUE_BIENES: BloqueSecciones = {
  modelos: [
    ...CATALOGOS_BIENES,
    BienInmueble,
    Vehiculo,
    BienMueble,
    InversionCuenta,
    InversionCuentaSaldo,
  ],
  manejadores: [
    BienesInmueblesManejador,
    VehiculosManejador,
    BienesMueblesManejador,
    InversionesManejador,
  ],
  sublistas: [],
  // GET /catalogos/descripcionesInversion?padre=<tipo de inversión> (getDescripcionInversion del viejo).
  catalogosDependientes: [
    {
      nombre: 'descripcionesInversion',
      modelo: BienSubTipoInversion,
      columnaTexto: 'valor',
      columnaPadre: 'tipoInversionId',
      orden: 'id',
    },
  ],
};
