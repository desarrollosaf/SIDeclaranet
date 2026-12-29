import { SECCIONES } from '../declaracion/secciones.catalogo';
import { SECCIONES_ACLARACION } from '../declaraciones-pdf/aclaraciones';
import { DESTINOS_ACLARACION } from './destinos-aclaracion';

describe('DESTINOS_ACLARACION', () => {
  it('cubre las 27 secciones', () => {
    for (const s of SECCIONES)
      expect(DESTINOS_ACLARACION[s.clave]).toBeDefined();
  });

  it('datos generales cuelga de la declaración (App\\Declaracion)', () => {
    expect(DESTINOS_ACLARACION['datos-generales']).toMatchObject({
      tipo: 'App\\Declaracion',
      tabla: null,
    });
  });

  it('el respaldo del PDF usa el mismo tipo que el destino', () => {
    for (const d of Object.values(DESTINOS_ACLARACION).filter(
      (x) => x.conRespaldo,
    )) {
      const seccion = SECCIONES_ACLARACION.find((s) => s.clave === d.clavePdf);
      expect(d.tipo).toBe(seccion?.respaldo);
    }
  });

  it('usa los tipos y tablas del sistema anterior', () => {
    expect(DESTINOS_ACLARACION['domicilio']).toMatchObject({
      tipo: 'App\\Domicilio',
      tabla: 'domicilios',
      tipoColumna: 'domiciliable_type',
      tipoValor: 'App\\Declaracion',
      conRespaldo: false,
    });
    expect(DESTINOS_ACLARACION['vehiculos']).toMatchObject({
      tipo: 'App\\Vehiculo',
      tabla: 'vehiculos',
      conRespaldo: true,
    });
    expect(DESTINOS_ACLARACION['declaracion-fiscal']).toMatchObject({
      tipo: 'App\\DocumentoSat',
      tabla: 'documento_sats',
      claveDeclaracion: 'declaracion_id',
    });
    expect(DESTINOS_ACLARACION['participacion-asociaciones'].tipo).toBe(
      'App\\ParticipacionDeclaracion',
    );
  });
});
