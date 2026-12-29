/* eslint-disable */
// Traducción automática y literal del foreach de declaracionesController@index del
// Declaranet anterior (API PDN/SESNA, ruta POST api/declaraciones). Se tradujo sentencia por
// sentencia para que la salida sea idéntica, incluidas sus rarezas (casos que sobrescriben
// arreglos, etc.). No "corregir" nada aquí sin acordarlo: la SESNA espera lo mismo que
// entregaba el sistema anterior.
// Diferencia deliberada con el sistema anterior: las variables ya NO pasan de una declaración a
// la siguiente (ver conservarSolo), porque así se mezclaban datos de personas distintas.
import {
  PhpArray,
  Variables,
  carbonFormato,
  comparar,
  concat,
  count,
  dim,
  dimQ,
  distinto,
  empty,
  explode,
  igual,
  intval,
  isset,
  mul,
  neg,
  prop,
  propQ,
  recorrer,
  strval,
  verdadero,
} from './php';

/** Contacto institucional que va en cada declaración (PDN_CONTACTO_CORREO y PDN_CONTACTO_NOMBRE). */
export interface ContactoPdn {
  correo: string;
  nombre: string;
}

export function armarResultados(v: Variables, contacto: ContactoPdn): void {
  for (const [k1, x1] of recorrer(v.leer('titles'))) {
    v.conservarSolo(['titles', 'temparray', 'temparrayMod']);
    v.escribir('key', k1);
    v.escribir('title', x1);
    if (igual(count(prop(v.leer('title'), 'datos_curriculares')), 0)) {
      v.escribirEn(
        'datosCurricularesDeclarante',
        ['escolaridad'],
        PhpArray.lista([]),
      );
      v.escribir('aclaraciones_datos_curriculares', null);
      v.escribirEn(
        'datosCurricularesDeclarante',
        ['escolaridad', undefined],
        PhpArray.de([
          ['tipoOperacion', null],
          [
            'nivel',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          [
            'institucionEducativa',
            PhpArray.de([
              ['nombre', null],
              ['ubicacion', null],
            ]),
          ],
          ['carreraAreaConocimiento', null],
          ['estatus', null],
          ['documentoObtenido', null],
          ['fechaObtencion', null],
        ]),
      );
      v.escribirEn(
        'datosCurricularesDeclarante',
        ['aclaracionesObservaciones'],
        v.leer('aclaraciones_datos_curriculares'),
      );
    } else {
      v.escribir('datosCurricularesDeclarante', PhpArray.lista([]));
      v.escribir('aclaraciones_datos_curriculares', null);
      for (const [k2, x2] of recorrer(
        prop(v.leer('title'), 'datos_curriculares'),
      )) {
        void k2;
        v.escribir('datosCurriculares', x2);
        if (
          !isset(
            propQ(
              propQ(v.silencioso('datosCurriculares'), 'documento'),
              'valor',
            ),
          )
        ) {
          v.escribir('documentoObtenido', null);
        } else {
          v.escribir(
            'documentoObtenido',
            prop(prop(v.leer('datosCurriculares'), 'documento'), 'valor'),
          );
        }
        if (igual(prop(v.leer('datosCurriculares'), 'nivel_id'), 4)) {
          v.escribir('nivelClave', 'BCH');
          v.escribir('nivelValor', 'BACHILLERATO');
        } else {
          if (igual(prop(v.leer('datosCurriculares'), 'nivel_id'), 10)) {
            v.escribir('nivelClave', null);
            v.escribir('nivelValor', null);
          } else {
            v.escribir(
              'nivelClave',
              prop(prop(v.leer('datosCurriculares'), 'nivel'), 'clave'),
            );
            v.escribir(
              'nivelValor',
              prop(prop(v.leer('datosCurriculares'), 'nivel'), 'valor'),
            );
          }
        }
        v.escribirEn(
          'datosCurricularesDeclarante',
          ['escolaridad', undefined],
          PhpArray.de([
            [
              'tipoOperacion',
              prop(
                prop(v.leer('datosCurriculares'), 'tipoOperaciones'),
                'valor',
              ),
            ],
            [
              'nivel',
              PhpArray.de([
                ['clave', v.leer('nivelClave')],
                ['valor', v.leer('nivelValor')],
              ]),
            ],
            [
              'institucionEducativa',
              PhpArray.de([
                [
                  'nombre',
                  prop(v.leer('datosCurriculares'), 'institucion_educativa'),
                ],
                [
                  'ubicacion',
                  prop(
                    prop(
                      v.leer('datosCurriculares'),
                      'LugarUbicacionInstitucion',
                    ),
                    'clave',
                  ),
                ],
              ]),
            ],
            [
              'carreraAreaConocimiento',
              prop(v.leer('datosCurriculares'), 'carrera_area'),
            ],
            [
              'estatus',
              prop(prop(v.leer('datosCurriculares'), 'estatus'), 'valor'),
            ],
            ['documentoObtenido', v.leer('documentoObtenido')],
            [
              'fechaObtencion',
              prop(v.leer('datosCurriculares'), 'fecha_documento'),
            ],
          ]),
        );
        v.escribir(
          'aclaraciones_datos_curriculares',
          concat(
            concat(v.leer('aclaraciones_datos_curriculares'), ' '),
            prop(v.leer('datosCurriculares'), 'observaciones'),
          ),
        );
      }
      v.escribirEn(
        'datosCurricularesDeclarante',
        ['aclaracionesObservaciones'],
        v.leer('aclaraciones_datos_curriculares'),
      );
    }
    if (igual(count(prop(v.leer('title'), 'experiencias_laborales')), 0)) {
      v.escribir('aclaraciones_experiencia', null);
      v.escribir('ninguno_experiencia', true);
      v.escribir('experiencia', PhpArray.lista([]));
      v.escribirEn(
        'experiencia',
        [undefined],
        PhpArray.de([
          ['tipoOperacion', null],
          [
            'ambitoSector',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          ['nivelOrdenGobierno', null],
          ['ambitoPublico', null],
          ['nombreEntePublico', null],
          ['areaAdscripcion', null],
          ['empleoCargoComision', null],
          ['funcionPrincipal', null],
          ['fechaIngreso', null],
          ['fechaEgreso', null],
          ['ubicacion', null],
        ]),
      );
    } else {
      v.escribir('ninguno_experiencia', false);
      v.escribir('aclaraciones_experiencia', null);
      for (const [k3, x3] of recorrer(
        prop(v.leer('title'), 'experiencias_laborales'),
      )) {
        void k3;
        v.escribir('experienciaLaboral', x3);
        if (
          igual(
            prop(v.leer('experienciaLaboral'), 'nivel_orden_gobierno_id'),
            null,
          )
        ) {
          v.escribir('nivelOrdenGobierno_experiencia', null);
        } else {
          v.escribir(
            'nivelOrdenGobierno_experiencia',
            prop(
              prop(v.leer('experienciaLaboral'), 'Nivelordengobiernos'),
              'valor',
            ),
          );
        }
        if (
          igual(prop(v.leer('experienciaLaboral'), 'ambito_publico_id'), null)
        ) {
          v.escribir('ambitoPublico_experiencia', null);
        } else {
          v.escribir(
            'ambitoPublico_experiencia',
            prop(prop(v.leer('experienciaLaboral'), 'ambitoPublicos'), 'valor'),
          );
        }
        if (
          igual(
            prop(v.leer('experienciaLaboral'), 'lugares_ubicacion_id'),
            null,
          )
        ) {
          v.escribir('ubiExp', null);
        } else {
          v.escribir(
            'ubiExp',
            prop(
              prop(v.leer('experienciaLaboral'), 'LugarUbicaciones'),
              'clave',
            ),
          );
        }
        v.escribir('experiencia', PhpArray.lista([]));
        if (igual(prop(v.leer('experienciaLaboral'), 'ambito_sector_id'), 1)) {
          v.escribirEn(
            'experiencia',
            [undefined],
            PhpArray.de([
              [
                'tipoOperacion',
                prop(
                  prop(v.leer('experienciaLaboral'), 'tipoOperaciones'),
                  'valor',
                ),
              ],
              [
                'ambitoSector',
                PhpArray.de([
                  [
                    'clave',
                    prop(
                      prop(v.leer('experienciaLaboral'), 'ambito_sectores'),
                      'clave',
                    ),
                  ],
                  [
                    'valor',
                    prop(
                      prop(v.leer('experienciaLaboral'), 'ambito_sectores'),
                      'valor',
                    ),
                  ],
                ]),
              ],
              ['nivelOrdenGobierno', v.leer('nivelOrdenGobierno_experiencia')],
              ['ambitoPublico', v.leer('ambitoPublico_experiencia')],
              [
                'nombreEntePublico',
                prop(v.leer('experienciaLaboral'), 'ente_publico'),
              ],
              [
                'areaAdscripcion',
                prop(v.leer('experienciaLaboral'), 'area_adscripcion'),
              ],
              [
                'empleoCargoComision',
                prop(v.leer('experienciaLaboral'), 'cargo_comision'),
              ],
              [
                'funcionPrincipal',
                prop(v.leer('experienciaLaboral'), 'funcion_pricipal'),
              ],
              [
                'fechaIngreso',
                prop(v.leer('experienciaLaboral'), 'fecha_ingreso'),
              ],
              [
                'fechaEgreso',
                prop(v.leer('experienciaLaboral'), 'fecha_egreso'),
              ],
              ['ubicacion', v.leer('ubiExp')],
            ]),
          );
        } else {
          if (
            igual(prop(v.leer('experienciaLaboral'), 'ambito_sector_id'), 2) ||
            igual(prop(v.leer('experienciaLaboral'), 'ambito_sector_id'), 3)
          ) {
            v.escribirEn(
              'experiencia',
              [undefined],
              PhpArray.de([
                [
                  'tipoOperacion',
                  prop(v.leer('experienciaLaboral'), 'tipoOperacion'),
                ],
                [
                  'ambitoSector',
                  PhpArray.de([
                    [
                      'clave',
                      prop(
                        prop(v.leer('experienciaLaboral'), 'ambito_sectores'),
                        'clave',
                      ),
                    ],
                    [
                      'valor',
                      prop(
                        prop(v.leer('experienciaLaboral'), 'ambito_sectores'),
                        'valor',
                      ),
                    ],
                  ]),
                ],
                [
                  'nombreEmpresaSociedadAsociacion',
                  prop(v.leer('experienciaLaboral'), 'nombre_empresa'),
                ],
                ['rfc', prop(v.leer('experienciaLaboral'), 'rfc')],
                ['area', prop(v.leer('experienciaLaboral'), 'area')],
                ['puesto', prop(v.leer('experienciaLaboral'), 'puesto')],
                [
                  'sector',
                  PhpArray.de([
                    [
                      'clave',
                      prop(
                        prop(v.leer('experienciaLaboral'), 'sectores'),
                        'clave',
                      ),
                    ],
                    [
                      'valor',
                      prop(
                        prop(v.leer('experienciaLaboral'), 'sectores'),
                        'valor',
                      ),
                    ],
                  ]),
                ],
                [
                  'fechaIngreso',
                  prop(v.leer('experienciaLaboral'), 'fecha_ingreso'),
                ],
                [
                  'fechaEgreso',
                  prop(v.leer('experienciaLaboral'), 'fecha_egreso'),
                ],
                ['ubicacion', v.leer('ubiExp')],
              ]),
            );
          }
        }
        v.escribir(
          'aclaraciones_experiencia',
          concat(
            concat(v.leer('aclaraciones_experiencia'), ' '),
            prop(v.leer('experienciaLaboral'), 'observaciones'),
          ),
        );
      }
    }
    v.escribir('dependientesE', PhpArray.lista([]));
    v.escribir('ninguno_dependientes', true);
    v.escribir(
      'domicilio_dep_mex',
      PhpArray.de([
        ['calle', null],
        ['numeroExterior', null],
        ['numeroInterior', null],
        ['coloniaLocalidad', null],
        [
          'municipioAlcaldia',
          PhpArray.de([
            ['clave', null],
            ['valor', null],
          ]),
        ],
        [
          'entidadFederativa',
          PhpArray.de([
            ['clave', null],
            ['valor', null],
          ]),
        ],
        ['codigoPostal', null],
      ]),
    );
    v.escribir(
      'domicilio_dep_ex',
      PhpArray.de([
        ['calle', null],
        ['numeroExterior', null],
        ['numeroInterior', null],
        ['ciudadLocalidad', null],
        ['estadoProvincia', null],
        ['pais', null],
        ['codigoPostal', null],
      ]),
    );
    v.escribir('dependiente_habita', null);
    v.escribirEn(
      'dependientesE',
      [undefined],
      PhpArray.de([
        ['tipoOperacion', null],
        ['nombre', null],
        ['primerApellido', null],
        ['segundoApellido', null],
        ['fechaNacimiento', null],
        ['rfc', null],
        [
          'parentescoRelacion',
          PhpArray.de([
            ['clave', null],
            ['valor', null],
          ]),
        ],
        ['extranjero', false],
        ['curp', null],
        ['habitaDomicilioDeclarante', false],
        ['lugarDondeReside', null],
        [
          'domicilioMexico',
          PhpArray.de([
            ['calle', null],
            ['numeroExterior', null],
            ['numeroInterior', null],
            ['coloniaLocalidad', null],
            [
              'municipioAlcaldia',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ],
            [
              'entidadFederativa',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ],
            ['codigoPostal', null],
          ]),
        ],
        [
          'domicilioExtranjero',
          PhpArray.de([
            ['calle', null],
            ['numeroExterior', null],
            ['numeroInterior', null],
            ['ciudadLocalidad', null],
            ['estadoProvincia', null],
            ['pais', null],
            ['codigoPostal', null],
          ]),
        ],
        [
          'actividadLaboral',
          PhpArray.de([
            ['clave', null],
            ['valor', null],
          ]),
        ],
        [
          'actividadLaboralSectorPublico',
          PhpArray.de([
            ['nivelOrdenGobierno', null],
            ['ambitoPublico', null],
            ['nombreEntePublico', null],
            ['areaAdscripcion', null],
            ['empleoCargoComision', null],
            ['funcionPrincipal', null],
            [
              'salarioMensualNeto',
              PhpArray.de([
                ['valor', null],
                ['moneda', null],
              ]),
            ],
            ['fechaIngreso', null],
          ]),
        ],
        [
          'actividadLaboralSectorPrivadoOtro',
          PhpArray.de([
            ['nombreEmpresaSociedadAsociacion', null],
            ['rfc', null],
            ['empleoCargo', null],
            ['fechaIngreso', null],
            [
              'salarioMensualNeto',
              PhpArray.de([
                ['valor', null],
                ['moneda', null],
              ]),
            ],
            ['proveedorContratistaGobierno', false],
            [
              'sector',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ],
          ]),
        ],
      ]),
    );
    v.escribir('aclaraciones_dependientes_economicos', null);
    v.escribir('bienesInmueblres', PhpArray.lista([]));
    if (distinto(count(prop(v.leer('title'), 'bienes_inmuebles')), 0)) {
      v.escribir('ninguno_bienesInmuebles', false);
      v.escribir('aclaraciones_bienesImuebles', null);
      for (const [k4, x4] of recorrer(
        prop(v.leer('title'), 'bienes_inmuebles'),
      )) {
        void k4;
        v.escribir('inmuebles', x4);
        if (
          igual(prop(v.leer('inmuebles'), 'titular_id'), 1) ||
          igual(prop(v.leer('inmuebles'), 'titular_id'), 2) ||
          igual(prop(v.leer('inmuebles'), 'titular_id'), 3) ||
          igual(prop(v.leer('inmuebles'), 'titular_id'), 4) ||
          igual(prop(v.leer('inmuebles'), 'titular_id'), 5) ||
          igual(prop(v.leer('inmuebles'), 'titular_id'), 6) ||
          igual(prop(v.leer('inmuebles'), 'titular_id'), 12) ||
          igual(prop(v.leer('inmuebles'), 'titular_id'), 13) ||
          igual(prop(v.leer('inmuebles'), 'titular_id'), 17) ||
          igual(prop(v.leer('inmuebles'), 'titular_id'), 18) ||
          igual(prop(v.leer('inmuebles'), 'titular_id'), 20) ||
          igual(prop(v.leer('inmuebles'), 'titular_id'), 21)
        ) {
          v.escribir(
            'aclaraciones_bienesImuebles',
            concat(
              concat(v.leer('aclaraciones_bienesImuebles'), ' '),
              prop(v.leer('inmuebles'), 'observaciones'),
            ),
          );
          v.escribir(
            'domicilio_inmueble',
            prop(v.leer('inmuebles'), 'domicilioInmueble'),
          );
          if (igual(v.leer('domicilio_inmueble'), null)) {
            v.escribir('colonia', null);
            v.escribir('calle', null);
            v.escribir('numeroExterior', null);
            v.escribir('numeroInterior', null);
            v.escribir('municipioClaves', null);
            v.escribir('municipioValors', null);
            v.escribir('entidadClaves', null);
            v.escribir('entidadValors', null);
            v.escribir('codigoPostal', null);
          } else {
            v.escribir(
              'colonia',
              prop(prop(v.leer('inmuebles'), 'domicilioInmueble'), 'colonia'),
            );
            v.escribir('calle', prop(v.leer('domicilio_inmueble'), 'calle'));
            v.escribir(
              'numeroExterior',
              prop(v.leer('domicilio_inmueble'), 'num_ext'),
            );
            v.escribir(
              'numeroInterior',
              prop(v.leer('domicilio_inmueble'), 'num_int'),
            );
            if (
              igual(prop(v.leer('domicilio_inmueble'), 'municipio_id'), null)
            ) {
              v.escribir('municipioClaves', null);
              v.escribir('municipioValors', null);
            } else {
              v.escribir(
                'municipioClaves',
                prop(
                  prop(v.leer('domicilio_inmueble'), 'municipio_domicilio'),
                  'clave',
                ),
              );
              v.escribir(
                'municipioValors',
                prop(
                  prop(v.leer('domicilio_inmueble'), 'municipio_domicilio'),
                  'municipio',
                ),
              );
            }
            if (igual(prop(v.leer('domicilio_inmueble'), 'entidad_id'), null)) {
              v.escribir('entidadClaves', null);
              v.escribir('entidadValors', null);
            } else {
              v.escribir(
                'entidadClaves',
                prop(
                  prop(v.leer('domicilio_inmueble'), 'entidad_domicilio'),
                  'clave',
                ),
              );
              v.escribir(
                'entidadValors',
                prop(
                  prop(v.leer('domicilio_inmueble'), 'entidad_domicilio'),
                  'entidad',
                ),
              );
            }
            v.escribir(
              'codigoPostal',
              prop(v.leer('domicilio_inmueble'), 'codigo_postal'),
            );
            v.escribir(
              'estadoProvincia',
              prop(v.leer('domicilio_inmueble'), 'entidad'),
            );
            v.escribir('pais', prop(v.leer('domicilio_inmueble'), 'pais'));
          }
          if (igual(prop(v.leer('inmuebles'), 'tipo_tercero_id'), null)) {
            v.escribir('tipoTerceroInmuebles', null);
            v.escribir('nombreRazonSocialInmuebles', null);
            v.escribir('rfcInmuebles', null);
          } else {
            if (
              igual(
                prop(prop(v.leer('inmuebles'), 'tipoTercero'), 'valor'),
                'PERSONA FÍSICA',
              )
            ) {
              v.escribir('tipoTerceroInmuebles', null);
              v.escribir('nombreRazonSocialInmuebles', null);
              v.escribir('rfcInmuebles', null);
            } else {
              v.escribir('tipoTerceroInmuebles', 'MORAL');
              v.escribir(
                'nombreRazonSocialInmuebles',
                prop(v.leer('inmuebles'), 'nombre_razon_tercero'),
              );
              v.escribir(
                'rfcInmuebles',
                prop(v.leer('inmuebles'), 'rfc_tercero'),
              );
            }
          }
          v.escribir(
            'ubicacion_inmueble_ex',
            PhpArray.de([
              ['calle', null],
              ['numeroExterior', null],
              ['numeroInterior', null],
              ['ciudadLocalidad', null],
              ['estadoProvincia', null],
              ['pais', null],
              ['codigoPostal', null],
            ]),
          );
          v.escribir(
            'ubicacion_inmueble_m',
            PhpArray.de([
              ['calle', null],
              ['numeroExterior', null],
              ['numeroInterior', null],
              ['coloniaLocalidad', null],
              [
                'municipioAlcaldia',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
              [
                'entidadFederativa',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
              ['codigoPostal', null],
            ]),
          );
          if (igual(prop(v.leer('inmuebles'), 'tipo_operacion_id'), 4)) {
            if (igual(prop(v.leer('inmuebles'), 'motivo_bajas_id'), null)) {
              v.escribir('bajaInmuebleClave', null);
              v.escribir('bajaInmuebleValor', null);
            } else {
              v.escribir(
                'bajaInmuebleClave',
                prop(prop(v.leer('inmuebles'), 'tipoBaja'), 'clave'),
              );
              v.escribir(
                'bajaInmuebleValor',
                prop(prop(v.leer('inmuebles'), 'tipoBaja'), 'valor'),
              );
            }
          } else {
            v.escribir('bajaInmuebleClave', null);
            v.escribir('bajaInmuebleValor', null);
          }
          if (
            igual(
              prop(prop(v.leer('inmuebles'), 'formaAdquisicion'), 'clave'),
              'DNC',
            ) ||
            igual(
              prop(prop(v.leer('inmuebles'), 'formaAdquisicion'), 'clave'),
              'HRN',
            ) ||
            igual(
              prop(prop(v.leer('inmuebles'), 'formaAdquisicion'), 'clave'),
              'PRM',
            )
          ) {
            v.escribir('formaPagoInmueble', null);
            v.escribir('valorAdquisicionClaveInmueble', null);
            v.escribir('valorAdquisicionValorInmueble', null);
          } else {
            v.escribir(
              'formaPagoInmueble',
              prop(prop(v.leer('inmuebles'), 'formaPago'), 'valor'),
            );
            v.escribir(
              'valorAdquisicionClaveInmueble',
              prop(v.leer('inmuebles'), 'valor_adquisicion'),
            );
            v.escribir(
              'valorAdquisicionValorInmueble',
              prop(prop(v.leer('inmuebles'), 'tipoMoneda'), 'clave'),
            );
          }
          if (
            igual(
              prop(prop(v.leer('inmuebles'), 'tipoTransmisor'), 'valor'),
              'PERSONA FÍSICA',
            )
          ) {
            v.escribir('tipoPersonaTransmisorInmuebles', null);
            v.escribir('nombreRazonSocialINM', null);
          } else {
            v.escribir('tipoPersonaTransmisorInmuebles', 'MORAL');
            v.escribir(
              'nombreRazonSocialINM',
              prop(v.leer('inmuebles'), 'nombre_razon_transmisor'),
            );
          }
          v.escribir('titularInmueble', PhpArray.lista([]));
          sw5: {
            const s5 = prop(v.leer('inmuebles'), 'titular_id');
            let m5 = false;
            if (m5 || igual(s5, 1)) {
              m5 = true;
              v.escribirEn(
                'titularInmueble',
                [undefined],
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              break sw5;
            }
            if (m5 || igual(s5, 2)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'CYG'],
                  ['valor', 'CÓNYUGE'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 3)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 4)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'CYG'],
                  ['valor', 'CÓNYUGE'],
                ]),
              );
              v.escribir(
                'titularInmueble3',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble3'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 5)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'CBN'],
                  ['valor', 'CONCUBINA O CONCUBINARIO'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 6)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'CBN'],
                  ['valor', 'CONCUBINA O CONCUBINARIO'],
                ]),
              );
              v.escribir(
                'titularInmueble3',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble3'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 7)) {
              m5 = true;
              v.escribir(
                'titularInmueble',
                PhpArray.de([
                  ['clave', 'CYG'],
                  ['valor', 'CÓNYUGE'],
                ]),
              );
              break sw5;
            }
            if (m5 || igual(s5, 8)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'CYG'],
                  ['valor', 'CÓNYUGE '],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 9)) {
              m5 = true;
              v.escribir(
                'titularInmueble',
                PhpArray.de([
                  ['clave', 'CBN'],
                  ['valor', 'CONCUBINA O CONCUBINARIO'],
                ]),
              );
              break sw5;
            }
            if (m5 || igual(s5, 10)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'CBN'],
                  ['valor', 'CONCUBINA O CONCUBINARIO'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              v.escribir(
                'titularInmueble',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              );
              break sw5;
            }
            if (m5 || igual(s5, 11)) {
              m5 = true;
              v.escribir(
                'titularInmueble',
                PhpArray.de([
                  ['clave', 'CVV'],
                  ['valor', 'CONVIVIENTE'],
                ]),
              );
              break sw5;
            }
            if (m5 || igual(s5, 12)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'CVV'],
                  ['valor', 'CONVIVIENTE'],
                ]),
              );
              v.escribirEn(
                'titularInversion',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInversion',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 13)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'CVV'],
                  ['valor', 'CONVIVIENTE'],
                ]),
              );
              v.escribir(
                'titularInmueble3',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble3'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 14)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'CVV'],
                  ['valor', 'CONVIVIENTE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONÓMICO'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 15)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'CVV'],
                  ['valor', 'CONVIVIENTE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONÓMICO'],
                ]),
              );
              v.escribir(
                'titularInmueble3',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble3'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 16)) {
              m5 = true;
              v.escribir(
                'titularInmueble',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONÓMICO'],
                ]),
              );
              break sw5;
            }
            if (m5 || igual(s5, 17)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 18)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribir(
                'titularInmueble3',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble3'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 19)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 20)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'CYG'],
                  ['valor', 'CÓNYUGE'],
                ]),
              );
              v.escribir(
                'titularInmueble3',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble3'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 21)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'CBN'],
                  ['valor', 'CONCUBINA O CONCUBINARIO'],
                ]),
              );
              v.escribir(
                'titularInmueble3',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble3'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 22)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'CYG'],
                  ['valor', 'CÓNYUGE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 23)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'CBN'],
                  ['valor', 'CONCUBINA O CONCUBINARIO'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw5;
            }
            if (m5 || igual(s5, 24)) {
              m5 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'CYG'],
                  ['valor', 'CÓNYUGE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribir(
                'titularInmueble3',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble2'),
              );
              v.escribirEn(
                'titularInmueble',
                [undefined],
                v.leer('titularInmueble3'),
              );
              break sw5;
            }
          }
          if (igual(prop(v.leer('inmuebles'), 'tituar_id'), null)) {
            v.escribir('titularClave', null);
            v.escribir('titularValor', null);
          } else {
            v.escribir(
              'titularClave',
              prop(prop(v.leer('inmuebles'), 'titularBien'), 'clave'),
            );
            v.escribir(
              'titularValor',
              prop(prop(v.leer('inmuebles'), 'titularBien'), 'valor'),
            );
          }
          v.escribirEn(
            'bienesInmueblres',
            [undefined],
            PhpArray.de([
              [
                'tipoOperacion',
                prop(prop(v.leer('inmuebles'), 'tipoOperaciones'), 'valor'),
              ],
              [
                'tipoInmueble',
                PhpArray.de([
                  [
                    'clave',
                    prop(prop(v.leer('inmuebles'), 'tipoInmueble'), 'clave'),
                  ],
                  [
                    'valor',
                    prop(prop(v.leer('inmuebles'), 'tipoInmueble'), 'valor'),
                  ],
                ]),
              ],
              ['titular', v.leer('titularInmueble')],
              [
                'porcentajePropiedad',
                intval(prop(v.leer('inmuebles'), 'porcentaje_propiedad')),
              ],
              [
                'superficieTerreno',
                PhpArray.de([
                  [
                    'valor',
                    intval(prop(v.leer('inmuebles'), 'superficie_terreno')),
                  ],
                  ['unidad', 'm2'],
                ]),
              ],
              [
                'superficieConstruccion',
                PhpArray.de([
                  [
                    'valor',
                    intval(
                      prop(v.leer('inmuebles'), 'superficie_construccion'),
                    ),
                  ],
                  ['unidad', 'm2'],
                ]),
              ],
              [
                'tercero',
                PhpArray.lista([
                  PhpArray.de([
                    ['tipoPersona', v.leer('tipoTerceroInmuebles')],
                    ['nombreRazonSocial', v.leer('nombreRazonSocialInmuebles')],
                    ['rfc', v.leer('rfcInmuebles')],
                  ]),
                ]),
              ],
              [
                'transmisor',
                PhpArray.lista([
                  PhpArray.de([
                    ['tipoPersona', v.leer('tipoPersonaTransmisorInmuebles')],
                    ['nombreRazonSocial', v.leer('nombreRazonSocialINM')],
                    ['rfc', null],
                    [
                      'relacion',
                      PhpArray.de([
                        ['clave', null],
                        ['valor', null],
                      ]),
                    ],
                  ]),
                ]),
              ],
              [
                'formaAdquisicion',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
              ['formaPago', null],
              [
                'valorAdquisicion',
                PhpArray.de([
                  ['valor', intval(v.leer('valorAdquisicionClaveInmueble'))],
                  ['moneda', v.leer('valorAdquisicionValorInmueble')],
                ]),
              ],
              [
                'fechaAdquisicion',
                prop(v.leer('inmuebles'), 'fecha_adquisicion'),
              ],
              ['datoIdentificacion', null],
              [
                'valorConformeA',
                prop(prop(v.leer('inmuebles'), 'valorConforme'), 'valor'),
              ],
              ['domicilioMexico', v.leer('ubicacion_inmueble_m')],
              ['domicilioExtranjero', v.leer('ubicacion_inmueble_ex')],
              [
                'motivoBaja',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
            ]),
          );
        }
      }
    } else {
      v.escribir('bienesInmueblres', PhpArray.lista([]));
      v.escribir('ninguno_bienesInmuebles', true);
      v.escribir('aclaraciones_bienesImuebles', null);
      v.escribirEn(
        'bienesInmueblres',
        [undefined],
        PhpArray.de([
          ['tipoOperacion', null],
          [
            'tipoInmueble',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          [
            'titular',
            PhpArray.lista([
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ]),
          ],
          ['porcentajePropiedad', null],
          [
            'superficieTerreno',
            PhpArray.de([
              ['valor', null],
              ['unidad', null],
            ]),
          ],
          [
            'superficieConstruccion',
            PhpArray.de([
              ['valor', null],
              ['unidad', null],
            ]),
          ],
          [
            'tercero',
            PhpArray.lista([
              PhpArray.de([
                ['tipoPersona', null],
                ['nombreRazonSocial', null],
                ['rfc', null],
              ]),
            ]),
          ],
          [
            'transmisor',
            PhpArray.lista([
              PhpArray.de([
                ['tipoPersona', null],
                ['nombreRazonSocial', null],
                ['rfc', null],
                [
                  'relacion',
                  PhpArray.de([
                    ['clave', null],
                    ['valor', null],
                  ]),
                ],
              ]),
            ]),
          ],
          [
            'formaAdquisicion',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          ['formaPago', null],
          [
            'valorAdquisicion',
            PhpArray.de([
              ['valor', null],
              ['moneda', null],
            ]),
          ],
          ['fechaAdquisicion', null],
          ['datoIdentificacion', null],
          ['valorConformeA', null],
          [
            'domicilioMexico',
            PhpArray.de([
              ['calle', null],
              ['numeroExterior', null],
              ['numeroInterior', null],
              ['coloniaLocalidad', null],
              [
                'municipioAlcaldia',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
              [
                'entidadFederativa',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
              ['codigoPostal', null],
            ]),
          ],
          [
            'domicilioExtranjero',
            PhpArray.de([
              ['calle', null],
              ['numeroExterior', null],
              ['numeroInterior', null],
              ['ciudadLocalidad', null],
              ['estadoProvincia', null],
              ['pais', null],
              ['codigoPostal', null],
            ]),
          ],
          [
            'motivoBaja',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
        ]),
      );
    }
    if (distinto(prop(v.leer('title'), 'fueServidorPublico'), null)) {
      if (
        igual(
          prop(
            prop(v.leer('title'), 'fueServidorPublico'),
            'fue_servidor_publico',
          ),
          1,
        )
      ) {
        v.escribir('anioAnterior', true);
        if (
          igual(
            prop(
              prop(v.leer('title'), 'fueServidorPublico'),
              'tipo_de_instrumento_id',
            ),
            null,
          )
        ) {
          v.escribir('servidorInstrumentoClave', null);
          v.escribir('servidorInstrumentoValor', null);
        } else {
          v.escribir(
            'servidorInstrumentoClave',
            prop(
              prop(
                prop(v.leer('title'), 'fueServidorPublico'),
                'TipoInstrumentosInve',
              ),
              'clave',
            ),
          );
          v.escribir(
            'servidorInstrumentoValor',
            prop(
              prop(
                prop(v.leer('title'), 'fueServidorPublico'),
                'TipoInstrumentosInve',
              ),
              'valor',
            ),
          );
        }
        if (
          igual(
            prop(
              prop(v.leer('title'), 'fueServidorPublico'),
              'tipo_de_bien_id',
            ),
            null,
          )
        ) {
          v.escribir('servidorBienEnajenado', null);
        } else {
          v.escribir(
            'servidorBienEnajenado',
            prop(
              prop(prop(v.leer('title'), 'fueServidorPublico'), 'TipoBien'),
              'valor',
            ),
          );
        }
        if (
          igual(
            prop(
              prop(v.leer('title'), 'fueServidorPublico'),
              'remuneracion_neta',
            ),
            null,
          )
        ) {
          v.escribir('monedaCargoPublico', null);
          v.escribir('remuneracion_neta', null);
        } else {
          v.escribir('monedaCargoPublico', 'MXN');
          v.escribir(
            'remuneracion_neta',
            intval(
              prop(
                prop(v.leer('title'), 'fueServidorPublico'),
                'remuneracion_neta',
              ),
            ),
          );
        }
        if (
          igual(
            prop(
              prop(v.leer('title'), 'fueServidorPublico'),
              'otros_ingresos_total',
            ),
            null,
          )
        ) {
          v.escribir('monedaOtrosTotal', null);
          v.escribir('otros_ingresos_total', null);
        } else {
          v.escribir('monedaOtrosTotal', 'MXN');
          v.escribir(
            'otros_ingresos_total',
            intval(
              prop(
                prop(v.leer('title'), 'fueServidorPublico'),
                'otros_ingresos_total',
              ),
            ),
          );
        }
        if (
          igual(
            prop(
              prop(v.leer('title'), 'fueServidorPublico'),
              'ingreso_por_actividad_ice',
            ),
            null,
          )
        ) {
          v.escribir('monedaICE', null);
          v.escribir('ingreso_por_actividad_ice', null);
        } else {
          v.escribir('monedaICE', 'MXN');
          v.escribir(
            'ingreso_por_actividad_ice',
            intval(
              prop(
                prop(v.leer('title'), 'fueServidorPublico'),
                'ingreso_por_actividad_ice',
              ),
            ),
          );
        }
        if (
          igual(
            prop(
              prop(v.leer('title'), 'fueServidorPublico'),
              'ingreso_por_actividad_financiera',
            ),
            null,
          )
        ) {
          v.escribir('monedaAFinanciera', null);
          v.escribir('ingreso_por_actividad_financiera', null);
        } else {
          v.escribir('monedaAFinanciera', 'MXN');
          v.escribir(
            'ingreso_por_actividad_financiera',
            intval(
              prop(
                prop(v.leer('title'), 'fueServidorPublico'),
                'ingreso_por_actividad_financiera',
              ),
            ),
          );
        }
        if (
          igual(
            prop(
              prop(v.leer('title'), 'fueServidorPublico'),
              'ingreso_por_servicios_profesionales',
            ),
            null,
          )
        ) {
          v.escribir('monedaSeProf', null);
          v.escribir('ingreso_por_servicios_profesionales', null);
        } else {
          v.escribir('monedaSeProf', 'MXN');
          v.escribir(
            'ingreso_por_servicios_profesionales',
            intval(
              prop(
                prop(v.leer('title'), 'fueServidorPublico'),
                'ingreso_por_servicios_profesionales',
              ),
            ),
          );
        }
        if (
          igual(
            prop(
              prop(v.leer('title'), 'fueServidorPublico'),
              'ingreso_por_enajenacion_bienes',
            ),
            null,
          )
        ) {
          v.escribir('monedaEnaBienes', null);
          v.escribir('ingreso_por_enajenacion_bienes', null);
        } else {
          v.escribir('monedaEnaBienes', 'MXN');
          v.escribir(
            'ingreso_por_enajenacion_bienes',
            intval(
              prop(
                prop(v.leer('title'), 'fueServidorPublico'),
                'ingreso_por_enajenacion_bienes',
              ),
            ),
          );
        }
        if (
          igual(
            prop(
              prop(v.leer('title'), 'fueServidorPublico'),
              'ingreso_otros_no_considerados',
            ),
            null,
          )
        ) {
          v.escribir('monedaOtros', null);
          v.escribir('ingreso_otros_no_considerados', null);
        } else {
          v.escribir('monedaOtros', 'MXN');
          v.escribir(
            'ingreso_otros_no_considerados',
            intval(
              prop(
                prop(v.leer('title'), 'fueServidorPublico'),
                'ingreso_otros_no_considerados',
              ),
            ),
          );
        }
        if (
          igual(
            prop(prop(v.leer('title'), 'fueServidorPublico'), 'ingreso_neto'),
            null,
          )
        ) {
          v.escribir('monedaIgNetos', null);
          v.escribir('ingreso_neto', null);
        } else {
          v.escribir('monedaIgNetos', 'MXN');
          v.escribir(
            'ingreso_neto',
            intval(
              prop(prop(v.leer('title'), 'fueServidorPublico'), 'ingreso_neto'),
            ),
          );
        }
        if (
          igual(
            prop(
              prop(v.leer('title'), 'fueServidorPublico'),
              'ingreso_neto_pareja',
            ),
            null,
          )
        ) {
          v.escribir('monedaInPareja', null);
          v.escribir('ingreso_neto_pareja', null);
        } else {
          v.escribir('monedaInPareja', 'MXN');
          v.escribir(
            'ingreso_neto_pareja',
            intval(
              prop(
                prop(v.leer('title'), 'fueServidorPublico'),
                'ingreso_neto_pareja',
              ),
            ),
          );
        }
        v.escribir(
          'servidor_anio_anterior',
          PhpArray.de([
            ['servidorPublicoAnioAnterior', v.leer('anioAnterior')],
            [
              'fechaIngreso',
              prop(prop(v.leer('title'), 'fueServidorPublico'), 'fecha_inicio'),
            ],
            [
              'fechaConclusion',
              prop(
                prop(v.leer('title'), 'fueServidorPublico'),
                'fecha_conclusion',
              ),
            ],
            [
              'remuneracionNetaCargoPublico',
              PhpArray.de([
                ['valor', v.leer('remuneracion_neta')],
                ['moneda', v.leer('monedaCargoPublico')],
              ]),
            ],
            [
              'otrosIngresosTotal',
              PhpArray.de([
                ['valor', v.leer('otros_ingresos_total')],
                ['moneda', v.leer('monedaOtrosTotal')],
              ]),
            ],
            [
              'actividadIndustrialComercialEmpresarial',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', v.leer('ingreso_por_actividad_ice')],
                    ['moneda', v.leer('monedaICE')],
                  ]),
                ],
                [
                  'actividades',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', v.leer('ingreso_por_actividad_ice')],
                          ['moneda', v.leer('monedaICE')],
                        ]),
                      ],
                      [
                        'nombreRazonSocial',
                        prop(
                          prop(v.leer('title'), 'fueServidorPublico'),
                          'nombre_razon_social',
                        ),
                      ],
                      [
                        'tipoNegocio',
                        prop(
                          prop(v.leer('title'), 'fueServidorPublico'),
                          'tipo_de_negocio',
                        ),
                      ],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'actividadFinanciera',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', v.leer('ingreso_por_actividad_financiera')],
                    ['moneda', v.leer('monedaAFinanciera')],
                  ]),
                ],
                [
                  'actividades',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', v.leer('ingreso_por_actividad_financiera')],
                          ['moneda', v.leer('monedaAFinanciera')],
                        ]),
                      ],
                      [
                        'tipoInstrumento',
                        PhpArray.de([
                          ['clave', v.leer('servidorInstrumentoClave')],
                          ['valor', v.leer('servidorInstrumentoValor')],
                        ]),
                      ],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'serviciosProfesionales',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', v.leer('ingreso_por_servicios_profesionales')],
                    ['moneda', v.leer('monedaSeProf')],
                  ]),
                ],
                [
                  'servicios',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          [
                            'valor',
                            v.leer('ingreso_por_servicios_profesionales'),
                          ],
                          ['moneda', v.leer('monedaSeProf')],
                        ]),
                      ],
                      [
                        'tipoServicio',
                        prop(
                          prop(v.leer('title'), 'fueServidorPublico'),
                          'tipo_de_servicio',
                        ),
                      ],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'enajenacionBienes',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', v.leer('ingreso_por_enajenacion_bienes')],
                    ['moneda', v.leer('monedaEnaBienes')],
                  ]),
                ],
                [
                  'bienes',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', v.leer('ingreso_por_enajenacion_bienes')],
                          ['moneda', v.leer('monedaEnaBienes')],
                        ]),
                      ],
                      ['tipoBienEnajenado', v.leer('servidorBienEnajenado')],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'otrosIngresos',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', v.leer('ingreso_otros_no_considerados')],
                    ['moneda', v.leer('monedaOtros')],
                  ]),
                ],
                [
                  'ingresos',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', v.leer('ingreso_otros_no_considerados')],
                          ['moneda', v.leer('monedaOtros')],
                        ]),
                      ],
                      [
                        'tipoIngreso',
                        prop(
                          prop(v.leer('title'), 'fueServidorPublico'),
                          'tipo_de_ingreso_no_considerado',
                        ),
                      ],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'ingresoNetoAnualDeclarante',
              PhpArray.de([
                ['valor', v.leer('ingreso_neto')],
                ['moneda', v.leer('monedaIgNetos')],
              ]),
            ],
            [
              'ingresoNetoAnualParejaDependiente',
              PhpArray.de([
                ['valor', v.leer('ingreso_neto_pareja')],
                ['moneda', v.leer('monedaInPareja')],
              ]),
            ],
            [
              'totalIngresosNetosAnuales',
              PhpArray.de([
                ['valor', -1],
                ['moneda', 'MXN'],
              ]),
            ],
            [
              'aclaracionesObservaciones',
              prop(
                prop(v.leer('title'), 'fueServidorPublico'),
                'observaciones',
              ),
            ],
          ]),
        );
      } else {
        v.escribir('anioAnterior', false);
        v.escribir(
          'servidor_anio_anterior',
          PhpArray.de([
            ['servidorPublicoAnioAnterior', v.leer('anioAnterior')],
            ['fechaIngreso', null],
            ['fechaConclusion', null],
            [
              'remuneracionNetaCargoPublico',
              PhpArray.de([
                ['valor', null],
                ['moneda', null],
              ]),
            ],
            [
              'otrosIngresosTotal',
              PhpArray.de([
                ['valor', null],
                ['moneda', null],
              ]),
            ],
            [
              'actividadIndustrialComercialEmpresarial',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                [
                  'actividades',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', null],
                          ['moneda', null],
                        ]),
                      ],
                      ['nombreRazonSocial', null],
                      ['tipoNegocio', null],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'actividadFinanciera',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                [
                  'actividades',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', null],
                          ['moneda', null],
                        ]),
                      ],
                      [
                        'tipoInstrumento',
                        PhpArray.de([
                          ['clave', null],
                          ['valor', null],
                        ]),
                      ],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'serviciosProfesionales',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                [
                  'servicios',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', null],
                          ['moneda', null],
                        ]),
                      ],
                      ['tipoServicio', null],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'enajenacionBienes',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                [
                  'bienes',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', null],
                          ['moneda', null],
                        ]),
                      ],
                      ['tipoBienEnajenado', null],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'otrosIngresos',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                [
                  'ingresos',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', null],
                          ['moneda', null],
                        ]),
                      ],
                      ['tipoIngreso', null],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'ingresoNetoAnualDeclarante',
              PhpArray.de([
                ['valor', null],
                ['moneda', null],
              ]),
            ],
            [
              'ingresoNetoAnualParejaDependiente',
              PhpArray.de([
                ['valor', null],
                ['moneda', null],
              ]),
            ],
            [
              'totalIngresosNetosAnuales',
              PhpArray.de([
                ['valor', -1],
                ['moneda', 'MXN'],
              ]),
            ],
            ['aclaracionesObservaciones', null],
          ]),
        );
      }
    } else {
      v.escribir('anioAnterior', false);
      v.escribir(
        'servidor_anio_anterior',
        PhpArray.de([
          ['servidorPublicoAnioAnterior', v.leer('anioAnterior')],
          ['fechaIngreso', null],
          ['fechaConclusion', null],
          [
            'remuneracionNetaCargoPublico',
            PhpArray.de([
              ['valor', null],
              ['moneda', null],
            ]),
          ],
          [
            'otrosIngresosTotal',
            PhpArray.de([
              ['valor', null],
              ['moneda', null],
            ]),
          ],
          [
            'actividadIndustrialComercialEmpresarial',
            PhpArray.de([
              [
                'remuneracionTotal',
                PhpArray.de([
                  ['valor', null],
                  ['moneda', null],
                ]),
              ],
              [
                'actividades',
                PhpArray.lista([
                  PhpArray.de([
                    [
                      'remuneracion',
                      PhpArray.de([
                        ['valor', null],
                        ['moneda', null],
                      ]),
                    ],
                    ['nombreRazonSocial', null],
                    ['tipoNegocio', null],
                  ]),
                ]),
              ],
            ]),
          ],
          [
            'actividadFinanciera',
            PhpArray.de([
              [
                'remuneracionTotal',
                PhpArray.de([
                  ['valor', null],
                  ['moneda', null],
                ]),
              ],
              [
                'actividades',
                PhpArray.lista([
                  PhpArray.de([
                    [
                      'remuneracion',
                      PhpArray.de([
                        ['valor', null],
                        ['moneda', null],
                      ]),
                    ],
                    [
                      'tipoInstrumento',
                      PhpArray.de([
                        ['clave', null],
                        ['valor', null],
                      ]),
                    ],
                  ]),
                ]),
              ],
            ]),
          ],
          [
            'serviciosProfesionales',
            PhpArray.de([
              [
                'remuneracionTotal',
                PhpArray.de([
                  ['valor', null],
                  ['moneda', null],
                ]),
              ],
              [
                'servicios',
                PhpArray.lista([
                  PhpArray.de([
                    [
                      'remuneracion',
                      PhpArray.de([
                        ['valor', null],
                        ['moneda', null],
                      ]),
                    ],
                    ['tipoServicio', null],
                  ]),
                ]),
              ],
            ]),
          ],
          [
            'enajenacionBienes',
            PhpArray.de([
              [
                'remuneracionTotal',
                PhpArray.de([
                  ['valor', null],
                  ['moneda', null],
                ]),
              ],
              [
                'bienes',
                PhpArray.lista([
                  PhpArray.de([
                    [
                      'remuneracion',
                      PhpArray.de([
                        ['valor', null],
                        ['moneda', null],
                      ]),
                    ],
                    ['tipoBienEnajenado', null],
                  ]),
                ]),
              ],
            ]),
          ],
          [
            'otrosIngresos',
            PhpArray.de([
              [
                'remuneracionTotal',
                PhpArray.de([
                  ['valor', null],
                  ['moneda', null],
                ]),
              ],
              [
                'ingresos',
                PhpArray.lista([
                  PhpArray.de([
                    [
                      'remuneracion',
                      PhpArray.de([
                        ['valor', null],
                        ['moneda', null],
                      ]),
                    ],
                    ['tipoIngreso', null],
                  ]),
                ]),
              ],
            ]),
          ],
          [
            'ingresoNetoAnualDeclarante',
            PhpArray.de([
              ['valor', null],
              ['moneda', null],
            ]),
          ],
          [
            'ingresoNetoAnualParejaDependiente',
            PhpArray.de([
              ['valor', null],
              ['moneda', null],
            ]),
          ],
          [
            'totalIngresosNetosAnuales',
            PhpArray.de([
              ['valor', -1],
              ['moneda', 'MXN'],
            ]),
          ],
          ['aclaracionesObservaciones', null],
        ]),
      );
    }
    if (igual(count(prop(v.leer('title'), 'vehiculos')), 0)) {
      v.escribir('vehiculos_d', PhpArray.lista([]));
      v.escribir('ninguno', true);
      v.escribir('aclaraciones_vehiculos', null);
      v.escribirEn(
        'vehiculos_d',
        [undefined],
        PhpArray.de([
          ['tipoOperacion', null],
          [
            'tipoVehiculo',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          [
            'titular',
            PhpArray.lista([
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ]),
          ],
          [
            'transmisor',
            PhpArray.lista([
              PhpArray.de([
                ['tipoPersona', null],
                ['nombreRazonSocial', null],
                ['rfc', null],
                [
                  'relacion',
                  PhpArray.de([
                    ['clave', null],
                    ['valor', null],
                  ]),
                ],
              ]),
            ]),
          ],
          ['marca', null],
          ['modelo', null],
          ['anio', null],
          ['numeroSerieRegistro', null],
          [
            'tercero',
            PhpArray.lista([
              PhpArray.de([
                ['tipoPersona', null],
                ['nombreRazonSocial', null],
                ['rfc', null],
              ]),
            ]),
          ],
          [
            'lugarRegistro',
            PhpArray.de([
              ['pais', null],
              [
                'entidadFederativa',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
            ]),
          ],
          [
            'formaAdquisicion',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          ['formaPago', null],
          [
            'valorAdquisicion',
            PhpArray.de([
              ['valor', null],
              ['moneda', null],
            ]),
          ],
          ['fechaAdquisicion', null],
          [
            'motivoBaja',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
        ]),
      );
    } else {
      v.escribir('vehiculos_d', PhpArray.lista([]));
      v.escribir('aclaraciones_vehiculos', null);
      v.escribir('ninguno', false);
      for (const [k6, x6] of recorrer(prop(v.leer('title'), 'vehiculos'))) {
        void k6;
        v.escribir('vehiculo', x6);
        if (
          igual(prop(v.leer('vehiculo'), 'titular_id'), 1) ||
          igual(prop(v.leer('vehiculo'), 'titular_id'), 2) ||
          igual(prop(v.leer('vehiculo'), 'titular_id'), 3) ||
          igual(prop(v.leer('vehiculo'), 'titular_id'), 4) ||
          igual(prop(v.leer('vehiculo'), 'titular_id'), 5) ||
          igual(prop(v.leer('vehiculo'), 'titular_id'), 6) ||
          igual(prop(v.leer('vehiculo'), 'titular_id'), 12) ||
          igual(prop(v.leer('vehiculo'), 'titular_id'), 13) ||
          igual(prop(v.leer('vehiculo'), 'titular_id'), 17) ||
          igual(prop(v.leer('vehiculo'), 'titular_id'), 18) ||
          igual(prop(v.leer('vehiculo'), 'titular_id'), 20) ||
          igual(prop(v.leer('vehiculo'), 'titular_id'), 21)
        ) {
          v.escribir(
            'aclaraciones_vehiculos',
            concat(
              concat(v.leer('aclaraciones_vehiculos'), ' '),
              prop(v.leer('vehiculo'), 'v_aclaraciones'),
            ),
          );
          if (igual(prop(v.leer('vehiculo'), 'tipoDePersona'), 1)) {
            v.escribir('nombre_razon', null);
            v.escribir('rfc_transmisor', null);
          } else {
            v.escribir(
              'nombre_razon',
              prop(v.leer('vehiculo'), 'v_nombreMoral'),
            );
            v.escribir('rfc_transmisor', null);
          }
          if (
            igual(prop(v.leer('vehiculo'), 'tipoPersonaTercero'), null) ||
            empty(propQ(v.silencioso('vehiculo'), 'tipoPersonaTercero'))
          ) {
            v.escribir('tipoPersona_tercero', null);
            v.escribir('nombreRazonSocial_tercero', null);
            v.escribir('rfc_tercero', null);
          } else {
            if (igual(prop(v.leer('vehiculo'), 'tipoPersonaTercero'), 1)) {
              v.escribir('tipoPersona_tercero', null);
              v.escribir('nombreRazonSocial_tercero', null);
              v.escribir('rfc_tercero', null);
            } else {
              v.escribir('tipoPersona_tercero', 'MORAL');
              v.escribir(
                'nombreRazonSocial_tercero',
                prop(v.leer('vehiculo'), 'bieniTerceroNombreM'),
              );
              v.escribir(
                'rfc_tercero',
                prop(v.leer('vehiculo'), 'bieniTerceroRfcM'),
              );
            }
          }
          v.escribir('motivoBajaVehiculoClave', null);
          v.escribir('motivoBajaVehiculoValor', null);
          if (
            igual(
              prop(prop(v.leer('vehiculo'), 'tipoAdquisicion'), 'clave'),
              'DNC',
            ) ||
            igual(
              prop(prop(v.leer('vehiculo'), 'tipoAdquisicion'), 'clave'),
              'HRN',
            ) ||
            igual(
              prop(prop(v.leer('vehiculo'), 'tipoAdquisicion'), 'clave'),
              'PRM',
            )
          ) {
            v.escribir('formaPagoVehiculo', null);
            v.escribir('valorAdquisicionVehiculo', null);
            v.escribir('tipoMonedaAdquisicionVehiculo', null);
          } else {
            v.escribir(
              'formaPagoVehiculo',
              prop(prop(v.leer('vehiculo'), 'pago'), 'valor'),
            );
            v.escribir(
              'valorAdquisicionVehiculo',
              intval(prop(v.leer('vehiculo'), 'v_valor')),
            );
            v.escribir(
              'tipoMonedaAdquisicionVehiculo',
              prop(prop(v.leer('vehiculo'), 'tipoMonedas'), 'clave'),
            );
          }
          if (
            igual(
              prop(prop(v.leer('vehiculo'), 'regimen'), 'valor'),
              'PERSONA FÍSICA',
            )
          ) {
            v.escribir('tipoPersonaTransmisorVehiculos', null);
            v.escribir('nombreRazonSocialV', null);
            v.escribir('rfcV', null);
          } else {
            v.escribir('tipoPersonaTransmisorVehiculos', 'MORAL');
            v.escribir('nombreRazonSocialV', v.leer('nombre_razon'));
            v.escribir('rfcV', v.leer('rfc_transmisor'));
          }
          if (igual(prop(v.leer('vehiculo'), 'entidades_id'), null)) {
            v.escribir('entidadVehiculosClave', null);
            v.escribir('entidadVehiculosValor', null);
          } else {
            v.escribir(
              'entidadVehiculosClave',
              prop(prop(v.leer('vehiculo'), 'entidades'), 'clave'),
            );
            v.escribir(
              'entidadVehiculosValor',
              prop(prop(v.leer('vehiculo'), 'entidades'), 'entidad'),
            );
          }
          v.escribir('titularVehiculos', PhpArray.lista([]));
          sw7: {
            const s7 = prop(v.leer('vehiculo'), 'titular_id');
            let m7 = false;
            if (m7 || igual(s7, 1)) {
              m7 = true;
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              break sw7;
            }
            if (m7 || igual(s7, 2)) {
              m7 = true;
              v.escribir(
                'titularInversion1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInversion2',
                PhpArray.de([
                  ['clave', 'CYG'],
                  ['valor', 'CÓNYUGE'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion2'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 3)) {
              m7 = true;
              v.escribir(
                'titularInversion1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInversion2',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion2'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 4)) {
              m7 = true;
              v.escribir(
                'titularInversion1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInversion2',
                PhpArray.de([
                  ['clave', 'CYG'],
                  ['valor', 'CÓNYUGE'],
                ]),
              );
              v.escribir(
                'titularInversion3',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion2'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion3'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 5)) {
              m7 = true;
              v.escribir(
                'titularInversion1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInversion2',
                PhpArray.de([
                  ['clave', 'CBN'],
                  ['valor', 'CONCUBINA O CONCUBINARIO'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion2'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 6)) {
              m7 = true;
              v.escribir(
                'titularInversion1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInversion2',
                PhpArray.de([
                  ['clave', 'CBN'],
                  ['valor', 'CONCUBINA O CONCUBINARIO'],
                ]),
              );
              v.escribir(
                'titularInversion3',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion2'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion3'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 7)) {
              m7 = true;
              v.escribir(
                'titularVehiculos',
                PhpArray.de([
                  ['clave', 'CYG'],
                  ['valor', 'CÓNYUGE'],
                ]),
              );
              break sw7;
            }
            if (m7 || igual(s7, 8)) {
              m7 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'CYG'],
                  ['valor', 'CÓNYUGE '],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 9)) {
              m7 = true;
              v.escribir(
                'titularVehiculos',
                PhpArray.de([
                  ['clave', 'CBN'],
                  ['valor', 'CONCUBINA O CONCUBINARIO'],
                ]),
              );
              break sw7;
            }
            if (m7 || igual(s7, 10)) {
              m7 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'CBN'],
                  ['valor', 'CONCUBINA O CONCUBINARIO'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 11)) {
              m7 = true;
              v.escribir(
                'titularVehiculos',
                PhpArray.de([
                  ['clave', 'CVV'],
                  ['valor', 'CONVIVIENTE'],
                ]),
              );
              break sw7;
            }
            if (m7 || igual(s7, 12)) {
              m7 = true;
              v.escribir(
                'titularInversion1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInversion2',
                PhpArray.de([
                  ['clave', 'CVV'],
                  ['valor', 'CONVIVIENTE'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion2'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 13)) {
              m7 = true;
              v.escribir(
                'titularInversion1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInversion2',
                PhpArray.de([
                  ['clave', 'CVV'],
                  ['valor', 'CONVIVIENTE'],
                ]),
              );
              v.escribir(
                'titularInversion3',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion2'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion3'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 14)) {
              m7 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'CVV'],
                  ['valor', 'CONVIVIENTE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONÓMICO'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 15)) {
              m7 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'CVV'],
                  ['valor', 'CONVIVIENTE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONÓMICO'],
                ]),
              );
              v.escribir(
                'titularInmueble3',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble2'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble3'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 16)) {
              m7 = true;
              v.escribir(
                'titularVehiculos',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONÓMICO'],
                ]),
              );
              break sw7;
            }
            if (m7 || igual(s7, 17)) {
              m7 = true;
              v.escribir(
                'titularInversion1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInversion2',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion2'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 18)) {
              m7 = true;
              v.escribir(
                'titularInversion1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInversion2',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribir(
                'titularInversion3',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion2'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion3'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 19)) {
              m7 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 20)) {
              m7 = true;
              v.escribir(
                'titularInversion1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInversion2',
                PhpArray.de([
                  ['clave', 'CYG'],
                  ['valor', 'CÓNYUGE'],
                ]),
              );
              v.escribir(
                'titularInversion3',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion2'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion3'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 21)) {
              m7 = true;
              v.escribir(
                'titularInversion1',
                PhpArray.de([
                  ['clave', 'DEC'],
                  ['valor', 'DECLARANTE'],
                ]),
              );
              v.escribir(
                'titularInversion2',
                PhpArray.de([
                  ['clave', 'CBN'],
                  ['valor', 'CONCUBINA O CONCUBINARIO'],
                ]),
              );
              v.escribir(
                'titularInversion3',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion2'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInversion3'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 22)) {
              m7 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'CYG'],
                  ['valor', 'CÓNYUGE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 23)) {
              m7 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'CBN'],
                  ['valor', 'CONCUBINA O CONCUBINARIO'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble2'),
              );
              break sw7;
            }
            if (m7 || igual(s7, 24)) {
              m7 = true;
              v.escribir(
                'titularInmueble1',
                PhpArray.de([
                  ['clave', 'CYG'],
                  ['valor', 'CÓNYUGE'],
                ]),
              );
              v.escribir(
                'titularInmueble2',
                PhpArray.de([
                  ['clave', 'DEN'],
                  ['valor', 'DEPENDIENTE ECONOMICO'],
                ]),
              );
              v.escribir(
                'titularInmueble3',
                PhpArray.de([
                  ['clave', 'CTER'],
                  ['valor', 'COPROPIEDAD CON TERCEROS'],
                ]),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble1'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble2'),
              );
              v.escribirEn(
                'titularVehiculos',
                [undefined],
                v.leer('titularInmueble3'),
              );
              break sw7;
            }
          }
          if (igual(prop(v.leer('vehiculo'), 'titular_id'), null)) {
            v.escribir('titularClave', null);
            v.escribir('titularValor', null);
          } else {
            v.escribir(
              'titularClave',
              prop(prop(v.leer('vehiculo'), 'titularBien'), 'clave'),
            );
            v.escribir(
              'titularValor',
              prop(prop(v.leer('vehiculo'), 'titularBien'), 'valor'),
            );
          }
          v.escribirEn(
            'vehiculos_d',
            [undefined],
            PhpArray.de([
              [
                'tipoOperacion',
                prop(prop(v.leer('vehiculo'), 'tipoOperaciones'), 'valor'),
              ],
              [
                'tipoVehiculo',
                PhpArray.de([
                  [
                    'clave',
                    prop(prop(v.leer('vehiculo'), 'tipo_vehiculo'), 'clave'),
                  ],
                  [
                    'valor',
                    prop(prop(v.leer('vehiculo'), 'tipo_vehiculo'), 'valor'),
                  ],
                ]),
              ],
              ['titular', v.leer('titularVehiculos')],
              [
                'transmisor',
                PhpArray.lista([
                  PhpArray.de([
                    ['tipoPersona', v.leer('tipoPersonaTransmisorVehiculos')],
                    ['nombreRazonSocial', v.leer('nombreRazonSocialV')],
                    ['rfc', v.leer('rfcV')],
                    [
                      'relacion',
                      PhpArray.de([
                        ['clave', null],
                        ['valor', null],
                      ]),
                    ],
                  ]),
                ]),
              ],
              ['marca', prop(v.leer('vehiculo'), 'v_marca')],
              ['modelo', prop(v.leer('vehiculo'), 'v_modelo')],
              ['anio', intval(prop(v.leer('vehiculo'), 'v_ano'))],
              ['numeroSerieRegistro', prop(v.leer('vehiculo'), 'v_num_serie')],
              [
                'tercero',
                PhpArray.lista([
                  PhpArray.de([
                    ['tipoPersona', v.leer('tipoPersona_tercero')],
                    ['nombreRazonSocial', v.leer('nombreRazonSocial_tercero')],
                    ['rfc', v.leer('rfc_tercero')],
                  ]),
                ]),
              ],
              [
                'lugarRegistro',
                PhpArray.de([
                  ['pais', prop(prop(v.leer('vehiculo'), 'registro'), 'clave')],
                  [
                    'entidadFederativa',
                    PhpArray.de([
                      ['clave', v.leer('entidadVehiculosClave')],
                      ['valor', v.leer('entidadVehiculosValor')],
                    ]),
                  ],
                ]),
              ],
              [
                'formaAdquisicion',
                PhpArray.de([
                  [
                    'clave',
                    prop(prop(v.leer('vehiculo'), 'tipoAdquisicion'), 'clave'),
                  ],
                  [
                    'valor',
                    prop(prop(v.leer('vehiculo'), 'tipoAdquisicion'), 'valor'),
                  ],
                ]),
              ],
              ['formaPago', v.leer('formaPagoVehiculo')],
              [
                'valorAdquisicion',
                PhpArray.de([
                  ['valor', v.leer('valorAdquisicionVehiculo')],
                  ['moneda', v.leer('tipoMonedaAdquisicionVehiculo')],
                ]),
              ],
              ['fechaAdquisicion', prop(v.leer('vehiculo'), 'v_fecha')],
              [
                'motivoBaja',
                PhpArray.de([
                  ['clave', v.leer('motivoBajaVehiculoClave')],
                  ['valor', v.leer('motivoBajaVehiculoValor')],
                ]),
              ],
            ]),
          );
        }
      }
    }
    v.escribir('muebles', PhpArray.lista([]));
    if (igual(count(prop(v.leer('title'), 'BienesMuebles')), 0)) {
      v.escribir('ninguno_muebles', true);
      v.escribir('aclaraciones_muebles', null);
      v.escribirEn(
        'muebles',
        [undefined],
        PhpArray.de([
          ['tipoOperacion', null],
          [
            'titular',
            PhpArray.lista([
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ]),
          ],
          [
            'tipoBien',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          [
            'transmisor',
            PhpArray.lista([
              PhpArray.de([
                ['tipoPersona', null],
                ['nombreRazonSocial', null],
                ['rfc', null],
                [
                  'relacion',
                  PhpArray.de([
                    ['clave', null],
                    ['valor', null],
                  ]),
                ],
              ]),
            ]),
          ],
          [
            'tercero',
            PhpArray.lista([
              PhpArray.de([
                ['tipoPersona', null],
                ['nombreRazonSocial', null],
                ['rfc', null],
              ]),
            ]),
          ],
          ['descripcionGeneralBien', null],
          [
            'formaAdquisicion',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          ['formaPago', null],
          [
            'valorAdquisicion',
            PhpArray.de([
              ['valor', null],
              ['moneda', null],
            ]),
          ],
          ['fechaAdquisicion', null],
          [
            'motivoBaja',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
        ]),
      );
    } else {
      // Corrección acordada del fallo heredado: el PHP original dejaba `ninguno_muebles`
      // sin valor cuando la declaración tenía muebles pero ninguno a nombre del declarante
      // (no entra al `titular_bien_id == 1` de abajo), y al leerlo después reventaba con 500.
      // Se inicializa en false antes del bucle, igual que la sección de vehículos: hay bienes
      // muebles capturados aunque ninguno sea del declarante, así que `ninguno` es false y la
      // lista va vacía (los de la pareja o dependientes no se envían, como el sistema anterior).
      v.escribir('ninguno_muebles', false);
      v.escribir('aclaraciones_muebles', null);
      v.escribir('muebles', PhpArray.lista([]));
      for (const [k8, x8] of recorrer(prop(v.leer('title'), 'BienesMuebles'))) {
        void k8;
        v.escribir('mueble', x8);
        if (igual(prop(v.leer('mueble'), 'titular_bien_id'), 1)) {
          v.escribir(
            'aclaraciones_muebles',
            concat(
              concat(v.leer('aclaraciones_muebles'), ' '),
              prop(v.leer('mueble'), 'aclaraciones'),
            ),
          );
          if (
            igual(prop(v.leer('mueble'), 'transmisor_propiedad_id'), null) ||
            empty(propQ(v.silencioso('mueble'), 'transmisor_propiedad_id'))
          ) {
            v.escribir('tipoPersona_transmisor', null);
            v.escribir('nombreRazonSocial_transmisor', null);
            v.escribir('rfc_transmisor', null);
          } else {
            if (igual(prop(v.leer('mueble'), 'transmisor_propiedad_id'), 1)) {
              v.escribir('tipoPersona_transmisor', null);
              v.escribir('nombreRazonSocial_transmisor', null);
              v.escribir('rfc_transmisor', null);
            } else {
              v.escribir('tipoPersona_transmisor', 'MORAL');
              v.escribir(
                'nombreRazonSocial_transmisor',
                prop(v.leer('mueble'), 'denominacion_rs_transmisor'),
              );
              v.escribir('rfc_transmisor', null);
            }
          }
          if (
            igual(prop(v.leer('mueble'), 'tipo_tercero_id'), null) ||
            empty(propQ(v.silencioso('mueble'), 'tipo_tercero_id'))
          ) {
            v.escribir('tipoPersona_tercero', null);
            v.escribir('nombreRazonSocial_tercero', null);
            v.escribir('rfc_tercero', null);
          } else {
            if (igual(prop(v.leer('mueble'), 'transmisor_propiedad_id'), 1)) {
              v.escribir('tipoPersona_tercero', null);
              v.escribir('nombreRazonSocial_tercero', null);
              v.escribir('rfc_tercero', null);
            } else {
              v.escribir('tipoPersona_tercero', 'MORAL');
              v.escribir(
                'nombreRazonSocial_tercero',
                prop(v.leer('mueble'), 'denominacion_razon'),
              );
              v.escribir('rfc_tercero', null);
            }
          }
          if (igual(prop(v.leer('mueble'), 'forma_pago_id'), null)) {
            v.escribir('formaPago_muebles', null);
          } else {
            v.escribir(
              'formaPago_muebles',
              prop(prop(v.leer('mueble'), 'FormaPago'), 'valor'),
            );
          }
          if (igual(prop(v.leer('mueble'), 'tipo_moneda_id'), null)) {
            v.escribir('moneda_muebles', null);
          } else {
            v.escribir(
              'moneda_muebles',
              prop(prop(v.leer('mueble'), 'TipoMoneda'), 'clave'),
            );
          }
          v.escribir('motivoBajaMuebleClave', null);
          v.escribir('motivoBajaMuebleValor', null);
          v.escribirEn(
            'muebles',
            [undefined],
            PhpArray.de([
              [
                'tipoOperacion',
                prop(prop(v.leer('mueble'), 'tipoOperaciones'), 'valor'),
              ],
              [
                'titular',
                PhpArray.lista([
                  PhpArray.de([
                    [
                      'clave',
                      prop(prop(v.leer('mueble'), 'TitularBien'), 'clave'),
                    ],
                    [
                      'valor',
                      prop(prop(v.leer('mueble'), 'TitularBien'), 'valor'),
                    ],
                  ]),
                ]),
              ],
              [
                'tipoBien',
                PhpArray.de([
                  ['clave', prop(prop(v.leer('mueble'), 'TipoBien'), 'clave')],
                  ['valor', prop(prop(v.leer('mueble'), 'TipoBien'), 'valor')],
                ]),
              ],
              [
                'transmisor',
                PhpArray.lista([
                  PhpArray.de([
                    ['tipoPersona', v.leer('tipoPersona_transmisor')],
                    [
                      'nombreRazonSocial',
                      v.leer('nombreRazonSocial_transmisor'),
                    ],
                    ['rfc', v.leer('rfc_transmisor')],
                    [
                      'relacion',
                      PhpArray.de([
                        ['clave', null],
                        ['valor', null],
                      ]),
                    ],
                  ]),
                ]),
              ],
              [
                'tercero',
                PhpArray.lista([
                  PhpArray.de([
                    ['tipoPersona', v.leer('tipoPersona_tercero')],
                    ['nombreRazonSocial', v.leer('nombreRazonSocial_tercero')],
                    ['rfc', v.leer('rfc_tercero')],
                  ]),
                ]),
              ],
              [
                'descripcionGeneralBien',
                prop(v.leer('mueble'), 'descripcion_bien'),
              ],
              [
                'formaAdquisicion',
                PhpArray.de([
                  [
                    'clave',
                    prop(prop(v.leer('mueble'), 'FormaAdquisicion'), 'clave'),
                  ],
                  [
                    'valor',
                    prop(prop(v.leer('mueble'), 'FormaAdquisicion'), 'valor'),
                  ],
                ]),
              ],
              ['formaPago', v.leer('formaPago_muebles')],
              [
                'valorAdquisicion',
                PhpArray.de([
                  [
                    'valor',
                    intval(prop(v.leer('mueble'), 'valor_adquisicion')),
                  ],
                  ['moneda', v.leer('moneda_muebles')],
                ]),
              ],
              ['fechaAdquisicion', prop(v.leer('mueble'), 'fecha_adquisicion')],
              [
                'motivoBaja',
                PhpArray.de([
                  ['clave', v.leer('motivoBajaMuebleClave')],
                  ['valor', v.leer('motivoBajaMuebleValor')],
                ]),
              ],
            ]),
          );
        }
      }
    }
    if (igual(count(prop(v.leer('title'), 'inversiones_cuentas')), 0)) {
      v.escribir('inversiones', PhpArray.lista([]));
      v.escribir('ninguno_inversiones', true);
      v.escribir('aclaraciones_inversiones', null);
      if (
        igual(prop(v.leer('title'), 'tipo_movimiento_id'), 1) ||
        igual(prop(v.leer('title'), 'tipo_movimiento_id'), 2)
      ) {
        v.escribirEn(
          'inversiones',
          [undefined],
          PhpArray.de([
            ['tipoOperacion', null],
            [
              'tipoInversion',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ],
            [
              'subTipoInversion',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ],
            [
              'titular',
              PhpArray.lista([
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ]),
            ],
            [
              'tercero',
              PhpArray.lista([
                PhpArray.de([
                  ['tipoPersona', null],
                  ['nombreRazonSocial', null],
                  ['rfc', null],
                ]),
              ]),
            ],
            ['numeroCuentaContrato', null],
            [
              'localizacionInversion',
              PhpArray.de([
                ['pais', null],
                ['institucionRazonSocial', null],
                ['rfc', null],
              ]),
            ],
            [
              'saldoSituacionActual',
              PhpArray.de([
                ['valor', null],
                ['moneda', null],
              ]),
            ],
          ]),
        );
      } else {
        if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 3)) {
          v.escribir('inversiones', PhpArray.lista([]));
          v.escribirEn(
            'inversiones',
            [undefined],
            PhpArray.de([
              ['tipoOperacion', null],
              [
                'tipoInversion',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
              [
                'subTipoInversion',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
              [
                'titular',
                PhpArray.lista([
                  PhpArray.de([
                    ['clave', null],
                    ['valor', null],
                  ]),
                ]),
              ],
              [
                'tercero',
                PhpArray.lista([
                  PhpArray.de([
                    ['tipoPersona', null],
                    ['nombreRazonSocial', null],
                    ['rfc', null],
                  ]),
                ]),
              ],
              ['numeroCuentaContrato', null],
              [
                'localizacionInversion',
                PhpArray.de([
                  ['pais', null],
                  ['institucionRazonSocial', null],
                  ['rfc', null],
                ]),
              ],
              [
                'saldoDiciembreAnterior',
                PhpArray.de([
                  ['valor', null],
                  ['moneda', null],
                ]),
              ],
              ['porcentajeIncrementoDecremento', intval(0)],
            ]),
          );
        } else {
          if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 4)) {
            v.escribirEn(
              'inversiones',
              [undefined],
              PhpArray.de([
                ['tipoOperacion', null],
                [
                  'tipoInversion',
                  PhpArray.de([
                    ['clave', null],
                    ['valor', null],
                  ]),
                ],
                [
                  'subTipoInversion',
                  PhpArray.de([
                    ['clave', null],
                    ['valor', null],
                  ]),
                ],
                [
                  'titular',
                  PhpArray.lista([
                    PhpArray.de([
                      ['clave', null],
                      ['valor', null],
                    ]),
                  ]),
                ],
                [
                  'tercero',
                  PhpArray.lista([
                    PhpArray.de([
                      ['tipoPersona', null],
                      ['nombreRazonSocial', null],
                      ['rfc', null],
                    ]),
                  ]),
                ],
                ['numeroCuentaContrato', null],
                [
                  'localizacionInversion',
                  PhpArray.de([
                    ['pais', null],
                    ['institucionRazonSocial', null],
                    ['rfc', null],
                  ]),
                ],
                [
                  'saldoFechaConclusion',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                ['porcentajeIncrementoDecremento', intval(0)],
              ]),
            );
          }
        }
      }
    } else {
      v.escribir('inversiones', PhpArray.lista([]));
      v.escribir('aclaraciones_inversiones', null);
      v.escribir('ninguno_inversiones', false);
      for (const [k9, x9] of recorrer(
        prop(v.leer('title'), 'inversiones_cuentas'),
      )) {
        void k9;
        v.escribir('inversion', x9);
        v.escribir(
          'aclaraciones_inversiones',
          concat(
            concat(v.leer('aclaraciones_inversiones'), ' '),
            prop(v.leer('inversion'), 'aclaraciones_observaciones'),
          ),
        );
        if (igual(prop(v.leer('inversion'), 'tipo_de_tercero_id'), null)) {
          v.escribir('tipoPersona_tercero', null);
          v.escribir('nombreRazonSocial_tercero', null);
          v.escribir('rfc_tercero', null);
        } else {
          if (
            igual(
              prop(prop(v.leer('inversion'), 'tipoTercero'), 'valor'),
              'PERSONA FISICA',
            )
          ) {
            v.escribir('tipoPersonaTerceroInversiones', null);
            v.escribir(
              'tipoPersona_tercero',
              v.leer('tipoPersonaTerceroInversiones'),
            );
            v.escribir('nombreRazonSocial_tercero', null);
            v.escribir('rfc_tercero', null);
          } else {
            v.escribir('tipoPersonaTerceroInversiones', 'MORAL');
            v.escribir(
              'tipoPersona_tercero',
              v.leer('tipoPersonaTerceroInversiones'),
            );
            v.escribir(
              'nombreRazonSocial_tercero',
              prop(v.leer('inversion'), 'nombre_del_tercero'),
            );
            v.escribir('rfc_tercero', prop(v.leer('inversion'), 'rfc_tercero'));
          }
        }
        v.escribir('titularInversionA', PhpArray.lista([]));
        sw10: {
          const s10 = prop(v.leer('inversion'), 'titular_inversion_id');
          let m10 = false;
          if (m10 || igual(s10, 1)) {
            m10 = true;
            v.escribirEn(
              'titularInversionA',
              [undefined],
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            break sw10;
          }
          if (m10 || igual(s10, 2)) {
            m10 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CYG'],
                ['valor', 'CÓNYUGE'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion2'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 3)) {
            m10 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CTER'],
                ['valor', 'COPROPIEDAD CON TERCEROS'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion2'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 4)) {
            m10 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CYG'],
                ['valor', 'CÓNYUGE'],
              ]),
            );
            v.escribir(
              'titularInversion3',
              PhpArray.de([
                ['clave', 'CTER'],
                ['valor', 'COPROPIEDAD CON TERCEROS'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion2'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion3'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 5)) {
            m10 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CBN'],
                ['valor', 'CONCUBINA O CONCUBINARIO'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion2'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 6)) {
            m10 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CBN'],
                ['valor', 'CONCUBINA O CONCUBINARIO'],
              ]),
            );
            v.escribir(
              'titularInversion3',
              PhpArray.de([
                ['clave', 'CTER'],
                ['valor', 'COPROPIEDAD CON TERCEROS'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion2'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion3'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 7)) {
            m10 = true;
            v.escribir(
              'titularInversionA',
              PhpArray.de([
                ['clave', 'CYG'],
                ['valor', 'CÓNYUGE'],
              ]),
            );
            break sw10;
          }
          if (m10 || igual(s10, 8)) {
            m10 = true;
            v.escribir(
              'titularInmueble1',
              PhpArray.de([
                ['clave', 'CYG'],
                ['valor', 'CÓNYUGE '],
              ]),
            );
            v.escribir(
              'titularInmueble2',
              PhpArray.de([
                ['clave', 'CTER'],
                ['valor', 'COPROPIEDAD CON TERCEROS'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble2'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 9)) {
            m10 = true;
            v.escribir(
              'titularInversionA',
              PhpArray.de([
                ['clave', 'CBN'],
                ['valor', 'CONCUBINA O CONCUBINARIO'],
              ]),
            );
            break sw10;
          }
          if (m10 || igual(s10, 10)) {
            m10 = true;
            v.escribir(
              'titularInmueble1',
              PhpArray.de([
                ['clave', 'CBN'],
                ['valor', 'CONCUBINA O CONCUBINARIO'],
              ]),
            );
            v.escribir(
              'titularInmueble2',
              PhpArray.de([
                ['clave', 'CTER'],
                ['valor', 'COPROPIEDAD CON TERCEROS'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble2'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 11)) {
            m10 = true;
            v.escribir(
              'titularInversionA',
              PhpArray.de([
                ['clave', 'CVV'],
                ['valor', 'CONVIVIENTE'],
              ]),
            );
            break sw10;
          }
          if (m10 || igual(s10, 12)) {
            m10 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CVV'],
                ['valor', 'CONVIVIENTE'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion2'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 13)) {
            m10 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CVV'],
                ['valor', 'CONVIVIENTE'],
              ]),
            );
            v.escribir(
              'titularInversion3',
              PhpArray.de([
                ['clave', 'CTER'],
                ['valor', 'COPROPIEDAD CON TERCEROS'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion2'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion3'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 14)) {
            m10 = true;
            v.escribir(
              'titularInmueble1',
              PhpArray.de([
                ['clave', 'CVV'],
                ['valor', 'CONVIVIENTE'],
              ]),
            );
            v.escribir(
              'titularInmueble2',
              PhpArray.de([
                ['clave', 'DEN'],
                ['valor', 'DEPENDIENTE ECONÓMICO'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble2'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 15)) {
            m10 = true;
            v.escribir(
              'titularInmueble1',
              PhpArray.de([
                ['clave', 'CVV'],
                ['valor', 'CONVIVIENTE'],
              ]),
            );
            v.escribir(
              'titularInmueble2',
              PhpArray.de([
                ['clave', 'DEN'],
                ['valor', 'DEPENDIENTE ECONÓMICO'],
              ]),
            );
            v.escribir(
              'titularInmueble3',
              PhpArray.de([
                ['clave', 'CTER'],
                ['valor', 'COPROPIEDAD CON TERCEROS'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble2'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble3'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 16)) {
            m10 = true;
            v.escribir(
              'titularInversionA',
              PhpArray.de([
                ['clave', 'DEN'],
                ['valor', 'DEPENDIENTE ECONÓMICO'],
              ]),
            );
            break sw10;
          }
          if (m10 || igual(s10, 17)) {
            m10 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'DEN'],
                ['valor', 'DEPENDIENTE ECONOMICO'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion2'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 18)) {
            m10 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'DEN'],
                ['valor', 'DEPENDIENTE ECONOMICO'],
              ]),
            );
            v.escribir(
              'titularInversion3',
              PhpArray.de([
                ['clave', 'CTER'],
                ['valor', 'COPROPIEDAD CON TERCEROS'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion2'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion3'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 19)) {
            m10 = true;
            v.escribir(
              'titularInversionA',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            );
            break sw10;
          }
          if (m10 || igual(s10, 20)) {
            m10 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CYG'],
                ['valor', 'CÓNYUGE'],
              ]),
            );
            v.escribir(
              'titularInversion3',
              PhpArray.de([
                ['clave', 'DEN'],
                ['valor', 'DEPENDIENTE ECONOMICO'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion2'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion3'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 21)) {
            m10 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CBN'],
                ['valor', 'CONCUBINA O CONCUBINARIO'],
              ]),
            );
            v.escribir(
              'titularInversion3',
              PhpArray.de([
                ['clave', 'DEN'],
                ['valor', 'DEPENDIENTE ECONOMICO'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion2'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInversion3'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 22)) {
            m10 = true;
            v.escribir(
              'titularInmueble1',
              PhpArray.de([
                ['clave', 'CYG'],
                ['valor', 'CÓNYUGE'],
              ]),
            );
            v.escribir(
              'titularInmueble2',
              PhpArray.de([
                ['clave', 'DEN'],
                ['valor', 'DEPENDIENTE ECONOMICO'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble2'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 23)) {
            m10 = true;
            v.escribir(
              'titularInmueble1',
              PhpArray.de([
                ['clave', 'CBN'],
                ['valor', 'CONCUBINA O CONCUBINARIO'],
              ]),
            );
            v.escribir(
              'titularInmueble2',
              PhpArray.de([
                ['clave', 'DEN'],
                ['valor', 'DEPENDIENTE ECONOMICO'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble2'),
            );
            break sw10;
          }
          if (m10 || igual(s10, 24)) {
            m10 = true;
            v.escribir(
              'titularInmueble1',
              PhpArray.de([
                ['clave', 'CYG'],
                ['valor', 'CÓNYUGE'],
              ]),
            );
            v.escribir(
              'titularInmueble2',
              PhpArray.de([
                ['clave', 'DEN'],
                ['valor', 'DEPENDIENTE ECONOMICO'],
              ]),
            );
            v.escribir(
              'titularInmueble3',
              PhpArray.de([
                ['clave', 'CTER'],
                ['valor', 'COPROPIEDAD CON TERCEROS'],
              ]),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble1'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble2'),
            );
            v.escribirEn(
              'titularInversionA',
              [undefined],
              v.leer('titularInmueble3'),
            );
            break sw10;
          }
        }
        v.escribir('saldo_a_la_fecha', null);
        v.escribir('porcentajeIncrementoDecremento', intval(0));
        if (
          igual(prop(v.leer('title'), 'tipo_movimiento_id'), 1) ||
          igual(prop(v.leer('title'), 'tipo_movimiento_id'), 2)
        ) {
          v.escribir('inversiones', PhpArray.lista([]));
          if (verdadero(prop(v.leer('inversion'), 'tipoInversion'))) {
            v.escribir(
              'claveInversion',
              prop(prop(v.leer('inversion'), 'tipoInversion'), 'clave'),
            );
            v.escribir(
              'valorInversion',
              prop(prop(v.leer('inversion'), 'tipoInversion'), 'valor'),
            );
          } else {
            v.escribir('claveInversion', null);
            v.escribir('valorInversion', null);
          }
          if (verdadero(prop(v.leer('inversion'), 'tipoInversion'))) {
            v.escribir(
              'claveSubInversion',
              prop(prop(v.leer('inversion'), 'subTipoInversiones'), 'clave'),
            );
            v.escribir(
              'valorSubInversion',
              prop(prop(v.leer('inversion'), 'subTipoInversiones'), 'valor'),
            );
          } else {
            v.escribir('claveSubInversion', null);
            v.escribir('valorSubInversion', null);
          }
          v.escribir(
            'claveInversion',
            v.escribirEn(
              'inversiones',
              [undefined],
              PhpArray.de([
                [
                  'tipoOperacion',
                  prop(prop(v.leer('inversion'), 'tipoOperaciones'), 'valor'),
                ],
                [
                  'tipoInversion',
                  PhpArray.de([
                    ['clave', v.leer('claveInversion')],
                    ['valor', v.leer('valorInversion')],
                  ]),
                ],
                [
                  'subTipoInversion',
                  PhpArray.de([
                    ['clave', v.leer('claveSubInversion')],
                    ['valor', v.leer('valorSubInversion')],
                  ]),
                ],
                ['titular', v.leer('titularInversionA')],
                [
                  'tercero',
                  PhpArray.lista([
                    PhpArray.de([
                      ['tipoPersona', v.leer('tipoPersona_tercero')],
                      [
                        'nombreRazonSocial',
                        v.leer('nombreRazonSocial_tercero'),
                      ],
                      ['rfc', v.leer('rfc_tercero')],
                    ]),
                  ]),
                ],
                ['numeroCuentaContrato', null],
                [
                  'localizacionInversion',
                  PhpArray.de([
                    [
                      'pais',
                      prop(
                        prop(v.leer('inversion'), 'ubicacionInversion'),
                        'clave',
                      ),
                    ],
                    [
                      'institucionRazonSocial',
                      prop(v.leer('inversion'), 'institucion_razon_social'),
                    ],
                    ['rfc', prop(v.leer('inversion'), 'rfc_titular')],
                  ]),
                ],
                [
                  'saldoSituacionActual',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
              ]),
            ),
          );
        } else {
          if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 3)) {
            v.escribir('inversiones', PhpArray.lista([]));
            if (verdadero(prop(v.leer('inversion'), 'tipoInversion'))) {
              v.escribir(
                'claveInversion',
                prop(prop(v.leer('inversion'), 'tipoInversion'), 'clave'),
              );
              v.escribir(
                'valorInversion',
                prop(prop(v.leer('inversion'), 'tipoInversion'), 'valor'),
              );
            } else {
              v.escribir('claveInversion', null);
              v.escribir('valorInversion', null);
            }
            if (verdadero(prop(v.leer('inversion'), 'tipoInversion'))) {
              v.escribir(
                'claveSubInversion',
                prop(prop(v.leer('inversion'), 'subTipoInversiones'), 'clave'),
              );
              v.escribir(
                'valorSubInversion',
                prop(prop(v.leer('inversion'), 'subTipoInversiones'), 'valor'),
              );
            } else {
              v.escribir('claveSubInversion', null);
              v.escribir('valorSubInversion', null);
            }
            v.escribirEn(
              'inversiones',
              [undefined],
              PhpArray.de([
                [
                  'tipoOperacion',
                  prop(prop(v.leer('inversion'), 'tipoOperaciones'), 'valor'),
                ],
                [
                  'tipoInversion',
                  PhpArray.de([
                    ['clave', v.leer('claveInversion')],
                    ['valor', v.leer('valorInversion')],
                  ]),
                ],
                [
                  'subTipoInversion',
                  PhpArray.de([
                    ['clave', v.leer('claveSubInversion')],
                    ['valor', v.leer('valorSubInversion')],
                  ]),
                ],
                ['titular', v.leer('titularInversionA')],
                [
                  'tercero',
                  PhpArray.lista([
                    PhpArray.de([
                      ['tipoPersona', v.leer('tipoPersona_tercero')],
                      [
                        'nombreRazonSocial',
                        v.leer('nombreRazonSocial_tercero'),
                      ],
                      ['rfc', v.leer('rfc_tercero')],
                    ]),
                  ]),
                ],
                ['numeroCuentaContrato', null],
                [
                  'localizacionInversion',
                  PhpArray.de([
                    [
                      'pais',
                      prop(
                        prop(v.leer('inversion'), 'ubicacionInversion'),
                        'clave',
                      ),
                    ],
                    [
                      'institucionRazonSocial',
                      prop(v.leer('inversion'), 'institucion_razon_social'),
                    ],
                    ['rfc', prop(v.leer('inversion'), 'rfc_titular')],
                  ]),
                ],
                [
                  'saldoDiciembreAnterior',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                [
                  'porcentajeIncrementoDecremento',
                  v.leer('porcentajeIncrementoDecremento'),
                ],
              ]),
            );
          } else {
            if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 4)) {
              v.escribir('inversiones', PhpArray.lista([]));
              if (verdadero(prop(v.leer('inversion'), 'tipoInversion'))) {
                v.escribir(
                  'claveInversion',
                  prop(prop(v.leer('inversion'), 'tipoInversion'), 'clave'),
                );
                v.escribir(
                  'valorInversion',
                  prop(prop(v.leer('inversion'), 'tipoInversion'), 'valor'),
                );
              } else {
                v.escribir('claveInversion', null);
                v.escribir('valorInversion', null);
              }
              if (verdadero(prop(v.leer('inversion'), 'tipoInversion'))) {
                v.escribir(
                  'claveSubInversion',
                  prop(
                    prop(v.leer('inversion'), 'subTipoInversiones'),
                    'clave',
                  ),
                );
                v.escribir(
                  'valorSubInversion',
                  prop(
                    prop(v.leer('inversion'), 'subTipoInversiones'),
                    'valor',
                  ),
                );
              } else {
                v.escribir('claveSubInversion', null);
                v.escribir('valorSubInversion', null);
              }
              v.escribirEn(
                'inversiones',
                [undefined],
                PhpArray.de([
                  [
                    'tipoOperacion',
                    prop(prop(v.leer('inversion'), 'tipoOperaciones'), 'valor'),
                  ],
                  [
                    'tipoInversion',
                    PhpArray.de([
                      ['clave', v.leer('claveInversion')],
                      ['valor', v.leer('valorInversion')],
                    ]),
                  ],
                  [
                    'subTipoInversion',
                    PhpArray.de([
                      ['clave', v.leer('claveSubInversion')],
                      ['valor', v.leer('valorSubInversion')],
                    ]),
                  ],
                  ['titular', v.leer('titularInversionA')],
                  [
                    'tercero',
                    PhpArray.lista([
                      PhpArray.de([
                        ['tipoPersona', v.leer('tipoPersona_tercero')],
                        [
                          'nombreRazonSocial',
                          v.leer('nombreRazonSocial_tercero'),
                        ],
                        ['rfc', v.leer('rfc_tercero')],
                      ]),
                    ]),
                  ],
                  ['numeroCuentaContrato', null],
                  [
                    'localizacionInversion',
                    PhpArray.de([
                      [
                        'pais',
                        prop(
                          prop(v.leer('inversion'), 'ubicacionInversion'),
                          'clave',
                        ),
                      ],
                      [
                        'institucionRazonSocial',
                        prop(v.leer('inversion'), 'institucion_razon_social'),
                      ],
                      ['rfc', prop(v.leer('inversion'), 'rfc_titular')],
                    ]),
                  ],
                  [
                    'saldoFechaConclusion',
                    PhpArray.de([
                      ['valor', null],
                      ['moneda', null],
                    ]),
                  ],
                  [
                    'porcentajeIncrementoDecremento',
                    v.leer('porcentajeIncrementoDecremento'),
                  ],
                ]),
              );
            }
          }
        }
      }
    }
    if (igual(count(prop(v.leer('title'), 'adeudos_pasivos')), 0)) {
      v.escribir('adeudos', PhpArray.lista([]));
      v.escribir('ninguno_adeudos', true);
      v.escribir('aclaraciones_adeudos', null);
      if (
        igual(prop(v.leer('title'), 'tipo_movimiento_id'), 1) ||
        igual(prop(v.leer('title'), 'tipo_movimiento_id'), 2)
      ) {
        v.escribirEn(
          'adeudos',
          [undefined],
          PhpArray.de([
            ['tipoOperacion', null],
            [
              'titular',
              PhpArray.lista([
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ]),
            ],
            [
              'tipoAdeudo',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ],
            ['numeroCuentaContrato', null],
            ['fechaAdquisicion', null],
            [
              'montoOriginal',
              PhpArray.de([
                ['valor', null],
                ['moneda', null],
              ]),
            ],
            [
              'saldoInsolutoSituacionActual',
              PhpArray.de([
                ['valor', null],
                ['moneda', null],
              ]),
            ],
            [
              'tercero',
              PhpArray.lista([
                PhpArray.de([
                  ['tipoPersona', null],
                  ['nombreRazonSocial', null],
                  ['rfc', null],
                ]),
              ]),
            ],
            [
              'otorganteCredito',
              PhpArray.de([
                ['tipoPersona', null],
                ['nombreInstitucion', null],
                ['rfc', null],
              ]),
            ],
            ['localizacionAdeudo', PhpArray.de([['pais', null]])],
          ]),
        );
      } else {
        if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 3)) {
          v.escribir('adeudos', PhpArray.lista([]));
          v.escribirEn(
            'adeudos',
            [undefined],
            PhpArray.de([
              ['tipoOperacion', null],
              [
                'titular',
                PhpArray.lista([
                  PhpArray.de([
                    ['clave', null],
                    ['valor', null],
                  ]),
                ]),
              ],
              [
                'tipoAdeudo',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
              ['numeroCuentaContrato', null],
              ['fechaAdquisicion', null],
              [
                'montoOriginal',
                PhpArray.de([
                  ['valor', null],
                  ['moneda', null],
                ]),
              ],
              [
                'saldoInsolutoDiciembreAnterior',
                PhpArray.de([
                  ['valor', null],
                  ['moneda', null],
                ]),
              ],
              ['porcentajeIncrementoDecremento', intval(0)],
              [
                'tercero',
                PhpArray.lista([
                  PhpArray.de([
                    ['tipoPersona', null],
                    ['nombreRazonSocial', null],
                    ['rfc', null],
                  ]),
                ]),
              ],
              [
                'otorganteCredito',
                PhpArray.de([
                  ['tipoPersona', null],
                  ['nombreInstitucion', null],
                  ['rfc', null],
                ]),
              ],
              ['localizacionAdeudo', PhpArray.de([['pais', null]])],
            ]),
          );
        } else {
          if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 4)) {
            v.escribir('adeudos', PhpArray.lista([]));
            v.escribirEn(
              'adeudos',
              [undefined],
              PhpArray.de([
                ['tipoOperacion', null],
                [
                  'titular',
                  PhpArray.lista([
                    PhpArray.de([
                      ['clave', null],
                      ['valor', null],
                    ]),
                  ]),
                ],
                [
                  'tipoAdeudo',
                  PhpArray.de([
                    ['clave', null],
                    ['valor', null],
                  ]),
                ],
                ['numeroCuentaContrato', null],
                ['fechaAdquisicion', null],
                [
                  'montoOriginal',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                [
                  'saldoInsolutoFechaConclusion',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                ['porcentajeIncrementoDecremento', intval(0)],
                [
                  'tercero',
                  PhpArray.lista([
                    PhpArray.de([
                      ['tipoPersona', null],
                      ['nombreRazonSocial', null],
                      ['rfc', null],
                    ]),
                  ]),
                ],
                [
                  'otorganteCredito',
                  PhpArray.de([
                    ['tipoPersona', null],
                    ['nombreInstitucion', null],
                    ['rfc', null],
                  ]),
                ],
                ['localizacionAdeudo', PhpArray.de([['pais', null]])],
              ]),
            );
          }
        }
      }
    } else {
      v.escribir('adeudos', PhpArray.lista([]));
      v.escribir('ninguno_adeudos', false);
      v.escribir('aclaraciones_adeudos', null);
      for (const [k11, x11] of recorrer(
        prop(v.leer('title'), 'adeudos_pasivos'),
      )) {
        void k11;
        v.escribir('adeudo', x11);
        v.escribir(
          'aclaraciones_adeudos',
          concat(
            concat(v.leer('aclaraciones_adeudos'), ' '),
            prop(v.leer('adeudo'), 'aclaraciones_observaciones'),
          ),
        );
        if (igual(prop(v.leer('adeudo'), 'codeudor_id'), null)) {
          v.escribir('tipoPersona_codeudor', null);
          v.escribir('nombreRazonSocial_codeudor', null);
          v.escribir('rfc_codeudor', null);
        } else {
          if (igual(prop(v.leer('adeudo'), 'codeudor_id'), 1)) {
            v.escribir('tipoPersonaCodeudorAdeudosT', null);
            v.escribir(
              'tipoPersona_codeudor',
              v.leer('tipoPersonaCodeudorAdeudosT'),
            );
            v.escribir('nombreRazonSocial_codeudor', null);
            v.escribir('rfc_codeudor', null);
          } else {
            if (igual(prop(v.leer('adeudo'), 'codeudor_id'), 2)) {
              v.escribir('tipoPersonaCodeudorAdeudosT', 'MORAL');
              v.escribir(
                'tipoPersona_codeudor',
                v.leer('tipoPersonaCodeudorAdeudosT'),
              );
              v.escribir(
                'nombreRazonSocial_codeudor',
                prop(v.leer('adeudo'), 'nombre_codeudor'),
              );
              v.escribir(
                'rfc_codeudor',
                prop(v.leer('adeudo'), 'rfc_codeudor'),
              );
            }
          }
        }
        if (igual(prop(v.leer('adeudo'), 'tipo_otorgante_id'), null)) {
          v.escribir('tipoPersona_otorgante', null);
          v.escribir('nombreRazonSocial_otorgante', null);
          v.escribir('rfc_otorgante', null);
        } else {
          if (igual(prop(v.leer('adeudo'), 'tipo_otorgante_id'), 1)) {
            v.escribir('tipoPersonaCodeudorAdeudosO', null);
            v.escribir(
              'tipoPersona_otorgante',
              v.leer('tipoPersonaCodeudorAdeudosO'),
            );
            v.escribir('nombreRazonSocial_otorgante', null);
            v.escribir('rfc_otorgante', null);
          } else {
            if (igual(prop(v.leer('adeudo'), 'tipo_otorgante_id'), 2)) {
              v.escribir('tipoPersonaCodeudorAdeudosO', 'MORAL');
              v.escribir(
                'tipoPersona_otorgante',
                v.leer('tipoPersonaCodeudorAdeudosO'),
              );
              v.escribir(
                'nombreRazonSocial_otorgante',
                prop(v.leer('adeudo'), 'nombre_otorgante'),
              );
              v.escribir(
                'rfc_otorgante',
                prop(v.leer('adeudo'), 'rfc_otorgante'),
              );
            }
          }
        }
        v.escribir('titularAdeudo', PhpArray.lista([]));
        sw12: {
          const s12 = prop(v.leer('adeudo'), 'titular_adeudo_id');
          let m12 = false;
          if (m12 || igual(s12, 1)) {
            m12 = true;
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            break sw12;
          }
          if (m12 || igual(s12, 2)) {
            m12 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CYG'],
                ['valor', 'CÓNYUGE'],
              ]),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion2'),
            );
            break sw12;
          }
          if (m12 || igual(s12, 3)) {
            m12 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CTER'],
                ['valor', 'COPROPIEDAD CON TERCEROS'],
              ]),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion2'),
            );
            break sw12;
          }
          if (m12 || igual(s12, 4)) {
            m12 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CYG'],
                ['valor', 'CÓNYUGE'],
              ]),
            );
            v.escribir(
              'titularInversion3',
              PhpArray.de([
                ['clave', 'CTER'],
                ['valor', 'COPROPIEDAD CON TERCEROS'],
              ]),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion2'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion3'),
            );
            break sw12;
          }
          if (m12 || igual(s12, 5)) {
            m12 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CBN'],
                ['valor', 'CONCUBINA O CONCUBINARIO'],
              ]),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion2'),
            );
            break sw12;
          }
          if (m12 || igual(s12, 6)) {
            m12 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CBN'],
                ['valor', 'CONCUBINA O CONCUBINARIO'],
              ]),
            );
            v.escribir(
              'titularInversion3',
              PhpArray.de([
                ['clave', 'CTER'],
                ['valor', 'COPROPIEDAD CON TERCEROS'],
              ]),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion2'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion3'),
            );
            break sw12;
          }
          if (m12 || igual(s12, 7)) {
            m12 = true;
            v.escribir(
              'titularAdeudo',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            );
            break sw12;
          }
          if (m12 || igual(s12, 8)) {
            m12 = true;
            v.escribir(
              'titularAdeudo',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            );
            break sw12;
          }
          if (m12 || igual(s12, 9)) {
            m12 = true;
            v.escribir(
              'titularAdeudo',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            );
            break sw12;
          }
          if (m12 || igual(s12, 10)) {
            m12 = true;
            v.escribir(
              'titularAdeudo',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            );
            break sw12;
          }
          if (m12 || igual(s12, 11)) {
            m12 = true;
            v.escribir(
              'titularAdeudo',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            );
            break sw12;
          }
          if (m12 || igual(s12, 12)) {
            m12 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CVV'],
                ['valor', 'CONVIVIENTE'],
              ]),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion2'),
            );
            break sw12;
          }
          if (m12 || igual(s12, 13)) {
            m12 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CVV'],
                ['valor', 'CONVIVIENTE'],
              ]),
            );
            v.escribir(
              'titularInversion3',
              PhpArray.de([
                ['clave', 'CTER'],
                ['valor', 'COPROPIEDAD CON TERCEROS'],
              ]),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion2'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion3'),
            );
            break sw12;
          }
          if (m12 || igual(s12, 14)) {
            m12 = true;
            v.escribir(
              'titularAdeudo',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            );
            break sw12;
          }
          if (m12 || igual(s12, 15)) {
            m12 = true;
            v.escribir(
              'titularAdeudo',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            );
            break sw12;
          }
          if (m12 || igual(s12, 16)) {
            m12 = true;
            v.escribir(
              'titularAdeudo',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            );
            break sw12;
          }
          if (m12 || igual(s12, 17)) {
            m12 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'DEN'],
                ['valor', 'DEPENDIENTE ECONOMICO'],
              ]),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion2'),
            );
            break sw12;
          }
          if (m12 || igual(s12, 18)) {
            m12 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'DEN'],
                ['valor', 'DEPENDIENTE ECONOMICO'],
              ]),
            );
            v.escribir(
              'titularInversion3',
              PhpArray.de([
                ['clave', 'CTER'],
                ['valor', 'COPROPIEDAD CON TERCEROS'],
              ]),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion2'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion3'),
            );
            break sw12;
          }
          if (m12 || igual(s12, 19)) {
            m12 = true;
            v.escribir(
              'titularAdeudo',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            );
            break sw12;
          }
          if (m12 || igual(s12, 20)) {
            m12 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CYG'],
                ['valor', 'CÓNYUGE'],
              ]),
            );
            v.escribir(
              'titularInversion3',
              PhpArray.de([
                ['clave', 'DEN'],
                ['valor', 'DEPENDIENTE ECONOMICO'],
              ]),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion2'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion3'),
            );
            break sw12;
          }
          if (m12 || igual(s12, 21)) {
            m12 = true;
            v.escribir(
              'titularInversion1',
              PhpArray.de([
                ['clave', 'DEC'],
                ['valor', 'DECLARANTE'],
              ]),
            );
            v.escribir(
              'titularInversion2',
              PhpArray.de([
                ['clave', 'CBN'],
                ['valor', 'CONCUBINA O CONCUBINARIO'],
              ]),
            );
            v.escribir(
              'titularInversion3',
              PhpArray.de([
                ['clave', 'DEN'],
                ['valor', 'DEPENDIENTE ECONOMICO'],
              ]),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion1'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion2'),
            );
            v.escribirEn(
              'titularAdeudo',
              [undefined],
              v.leer('titularInversion3'),
            );
            break sw12;
          }
          if (m12 || igual(s12, 22)) {
            m12 = true;
            v.escribir(
              'titularAdeudo',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            );
            break sw12;
          }
          if (m12 || igual(s12, 23)) {
            m12 = true;
            v.escribir(
              'titularAdeudo',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            );
            break sw12;
          }
          if (m12 || igual(s12, 24)) {
            m12 = true;
            v.escribir(
              'titularAdeudo',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            );
            break sw12;
          }
        }
        if (
          igual(prop(v.leer('title'), 'tipo_movimiento_id'), 1) ||
          igual(prop(v.leer('title'), 'tipo_movimiento_id'), 2)
        ) {
          v.escribir('adeudos', PhpArray.lista([]));
          v.escribirEn(
            'adeudos',
            [undefined],
            PhpArray.de([
              [
                'tipoOperacion',
                prop(prop(v.leer('adeudo'), 'tipoOperaciones'), 'valor'),
              ],
              ['titular', v.leer('titularAdeudo')],
              [
                'tipoAdeudo',
                PhpArray.de([
                  [
                    'clave',
                    prop(prop(v.leer('adeudo'), 'tipoAdeudo'), 'clave'),
                  ],
                  [
                    'valor',
                    prop(prop(v.leer('adeudo'), 'tipoAdeudo'), 'valor'),
                  ],
                ]),
              ],
              ['numeroCuentaContrato', null],
              ['fechaAdquisicion', prop(v.leer('adeudo'), 'fecha_adquisicion')],
              [
                'montoOriginal',
                PhpArray.de([
                  ['valor', intval(prop(v.leer('adeudo'), 'monto_adeudo'))],
                  [
                    'moneda',
                    prop(prop(v.leer('adeudo'), 'tipoMoneda'), 'clave'),
                  ],
                ]),
              ],
              [
                'saldoInsolutoSituacionActual',
                PhpArray.de([
                  ['valor', null],
                  ['moneda', null],
                ]),
              ],
              [
                'tercero',
                PhpArray.lista([
                  PhpArray.de([
                    ['tipoPersona', v.leer('tipoPersona_codeudor')],
                    ['nombreRazonSocial', v.leer('nombreRazonSocial_codeudor')],
                    ['rfc', v.leer('rfc_codeudor')],
                  ]),
                ]),
              ],
              [
                'otorganteCredito',
                PhpArray.de([
                  ['tipoPersona', v.leer('tipoPersona_otorgante')],
                  ['nombreInstitucion', v.leer('nombreRazonSocial_otorgante')],
                  ['rfc', v.leer('rfc_otorgante')],
                ]),
              ],
              [
                'localizacionAdeudo',
                PhpArray.de([
                  [
                    'pais',
                    prop(prop(v.leer('adeudo'), 'LugarUbicacion'), 'clave'),
                  ],
                ]),
              ],
            ]),
          );
        } else {
          if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 3)) {
            v.escribir('adeudos', PhpArray.lista([]));
            v.escribirEn(
              'adeudos',
              [undefined],
              PhpArray.de([
                [
                  'tipoOperacion',
                  prop(prop(v.leer('adeudo'), 'tipoOperaciones'), 'valor'),
                ],
                ['titular', v.leer('titularAdeudo')],
                [
                  'tipoAdeudo',
                  PhpArray.de([
                    [
                      'clave',
                      prop(prop(v.leer('adeudo'), 'tipoAdeudo'), 'clave'),
                    ],
                    [
                      'valor',
                      prop(prop(v.leer('adeudo'), 'tipoAdeudo'), 'valor'),
                    ],
                  ]),
                ],
                ['numeroCuentaContrato', null],
                [
                  'fechaAdquisicion',
                  prop(v.leer('adeudo'), 'fecha_adquisicion'),
                ],
                [
                  'montoOriginal',
                  PhpArray.de([
                    ['valor', intval(prop(v.leer('adeudo'), 'monto_adeudo'))],
                    [
                      'moneda',
                      prop(prop(v.leer('adeudo'), 'tipoMoneda'), 'clave'),
                    ],
                  ]),
                ],
                [
                  'saldoInsolutoDiciembreAnterior',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                [
                  'porcentajeIncrementoDecremento',
                  intval(
                    prop(v.leer('adeudo'), 'porcentajeIncrementoDecremento'),
                  ),
                ],
                [
                  'tercero',
                  PhpArray.lista([
                    PhpArray.de([
                      ['tipoPersona', v.leer('tipoPersona_codeudor')],
                      [
                        'nombreRazonSocial',
                        v.leer('nombreRazonSocial_codeudor'),
                      ],
                      ['rfc', v.leer('rfc_codeudor')],
                    ]),
                  ]),
                ],
                [
                  'otorganteCredito',
                  PhpArray.de([
                    ['tipoPersona', v.leer('tipoPersona_otorgante')],
                    [
                      'nombreInstitucion',
                      v.leer('nombreRazonSocial_otorgante'),
                    ],
                    ['rfc', v.leer('rfc_otorgante')],
                  ]),
                ],
                [
                  'localizacionAdeudo',
                  PhpArray.de([
                    [
                      'pais',
                      prop(prop(v.leer('adeudo'), 'LugarUbicacion'), 'clave'),
                    ],
                  ]),
                ],
              ]),
            );
          } else {
            if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 4)) {
              v.escribir('adeudos', PhpArray.lista([]));
              v.escribirEn(
                'adeudos',
                [undefined],
                PhpArray.de([
                  [
                    'tipoOperacion',
                    prop(prop(v.leer('adeudo'), 'tipoOperaciones'), 'valor'),
                  ],
                  ['titular', v.leer('titularAdeudo')],
                  [
                    'tipoAdeudo',
                    PhpArray.de([
                      [
                        'clave',
                        prop(prop(v.leer('adeudo'), 'tipoAdeudo'), 'clave'),
                      ],
                      [
                        'valor',
                        prop(prop(v.leer('adeudo'), 'tipoAdeudo'), 'valor'),
                      ],
                    ]),
                  ],
                  ['numeroCuentaContrato', null],
                  [
                    'fechaAdquisicion',
                    prop(v.leer('adeudo'), 'fecha_adquisicion'),
                  ],
                  [
                    'montoOriginal',
                    PhpArray.de([
                      ['valor', intval(prop(v.leer('adeudo'), 'monto_adeudo'))],
                      [
                        'moneda',
                        prop(prop(v.leer('adeudo'), 'tipoMoneda'), 'clave'),
                      ],
                    ]),
                  ],
                  [
                    'saldoInsolutoFechaConclusion',
                    PhpArray.de([
                      ['valor', null],
                      ['moneda', null],
                    ]),
                  ],
                  [
                    'porcentajeIncrementoDecremento',
                    intval(
                      prop(v.leer('adeudo'), 'porcentajeIncrementoDecremento'),
                    ),
                  ],
                  [
                    'tercero',
                    PhpArray.lista([
                      PhpArray.de([
                        ['tipoPersona', v.leer('tipoPersona_codeudor')],
                        [
                          'nombreRazonSocial',
                          v.leer('nombreRazonSocial_codeudor'),
                        ],
                        ['rfc', v.leer('rfc_codeudor')],
                      ]),
                    ]),
                  ],
                  [
                    'otorganteCredito',
                    PhpArray.de([
                      ['tipoPersona', v.leer('tipoPersona_otorgante')],
                      [
                        'nombreInstitucion',
                        v.leer('nombreRazonSocial_otorgante'),
                      ],
                      ['rfc', v.leer('rfc_otorgante')],
                    ]),
                  ],
                  [
                    'localizacionAdeudo',
                    PhpArray.de([
                      [
                        'pais',
                        prop(prop(v.leer('adeudo'), 'LugarUbicacion'), 'clave'),
                      ],
                    ]),
                  ],
                ]),
              );
            }
          }
        }
      }
    }
    if (igual(count(prop(v.leer('title'), 'prestamosComodato')), 0)) {
      v.escribir('prestamoComoDato_inmueble', PhpArray.lista([]));
      v.escribir('prestamoComoDato_vehiculo', PhpArray.lista([]));
      v.escribir('ninguno_prestamo', true);
      v.escribir('aclaraciones_prestamos', null);
      v.escribir('tipoOperacionPrestamo', null);
      v.escribir(
        'prestamoComoDato_inmueble',
        PhpArray.de([
          [
            'tipoInmueble',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          [
            'domicilioMexico',
            PhpArray.de([
              ['calle', null],
              ['numeroExterior', null],
              ['numeroInterior', null],
              ['coloniaLocalidad', null],
              [
                'municipioAlcaldia',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
              [
                'entidadFederativa',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
              ['codigoPostal', null],
            ]),
          ],
          [
            'domicilioExtranjero',
            PhpArray.de([
              ['calle', null],
              ['numeroExterior', null],
              ['numeroInterior', null],
              ['ciudadLocalidad', null],
              ['estadoProvincia', null],
              ['pais', null],
              ['codigoPostal', null],
            ]),
          ],
        ]),
      );
      v.escribir(
        'prestamoComoDato_vehiculo',
        PhpArray.de([
          [
            'tipo',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          ['marca', null],
          ['modelo', null],
          ['anio', null],
          ['numeroSerieRegistro', null],
          [
            'lugarRegistro',
            PhpArray.de([
              ['pais', null],
              [
                'entidadFederativa',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
            ]),
          ],
        ]),
      );
    } else {
      v.escribir('ninguno_prestamo', false);
      v.escribir('aclaraciones_prestamos', null);
      for (const [k13, x13] of recorrer(
        prop(v.leer('title'), 'prestamosComodato'),
      )) {
        void k13;
        v.escribir('prestamo', x13);
        v.escribir(
          'aclaraciones_prestamos',
          concat(
            concat(v.leer('aclaraciones_prestamos'), ' '),
            prop(v.leer('prestamo'), 'observaciones'),
          ),
        );
        if (igual(igual(prop(v.leer('prestamo'), 'tipo_bien_id'), 2), true)) {
          v.escribir(
            'prestamo_inmueble',
            prop(v.leer('prestamo'), 'inmuebles'),
          );
          v.escribir(
            'prestamo_inm_dom',
            prop(prop(v.leer('prestamo'), 'inmuebles'), 'domicilio'),
          );
          v.escribir(
            'tipoOperacionPrestamo',
            prop(prop(v.leer('prestamo'), 'tipoOperaciones'), 'valor'),
          );
          v.escribir('prestamoComoDato_inmueble', PhpArray.lista([]));
          v.escribir(
            'prestamoComoDato_inmueble',
            PhpArray.de([
              [
                'tipoInmueble',
                PhpArray.de([
                  [
                    'clave',
                    prop(
                      prop(v.leer('prestamo_inmueble'), 'tipoInmueble'),
                      'clave',
                    ),
                  ],
                  [
                    'valor',
                    prop(
                      prop(v.leer('prestamo_inmueble'), 'tipoInmueble'),
                      'valor',
                    ),
                  ],
                ]),
              ],
              [
                'domicilioMexico',
                PhpArray.de([
                  ['calle', null],
                  ['numeroExterior', null],
                  ['numeroInterior', null],
                  ['coloniaLocalidad', null],
                  [
                    'municipioAlcaldia',
                    PhpArray.de([
                      ['clave', null],
                      ['valor', null],
                    ]),
                  ],
                  [
                    'entidadFederativa',
                    PhpArray.de([
                      ['clave', null],
                      ['valor', null],
                    ]),
                  ],
                  ['codigoPostal', null],
                ]),
              ],
              [
                'domicilioExtranjero',
                PhpArray.de([
                  ['calle', null],
                  ['numeroExterior', null],
                  ['numeroInterior', null],
                  ['ciudadLocalidad', null],
                  ['estadoProvincia', null],
                  ['pais', null],
                  ['codigoPostal', null],
                ]),
              ],
            ]),
          );
        }
        if (igual(igual(prop(v.leer('prestamo'), 'tipo_bien_id'), 3), true)) {
          v.escribir('prestamoComoDato_vehiculo', PhpArray.lista([]));
          v.escribir(
            'prestamo_vehiculo',
            prop(v.leer('prestamo'), 'vehiculos'),
          );
          v.escribir(
            'tipoOperacionPrestamo',
            prop(prop(v.leer('prestamo'), 'tipoOperaciones'), 'valor'),
          );
          v.escribir(
            'prestamoComoDato_vehiculo',
            PhpArray.de([
              [
                'tipo',
                PhpArray.de([
                  [
                    'clave',
                    prop(
                      prop(v.leer('prestamo_vehiculo'), 'tipo_vehiculo'),
                      'clave',
                    ),
                  ],
                  [
                    'valor',
                    prop(
                      prop(v.leer('prestamo_vehiculo'), 'tipo_vehiculo'),
                      'valor',
                    ),
                  ],
                ]),
              ],
              ['marca', prop(v.leer('prestamo_vehiculo'), 'v_marca')],
              ['modelo', prop(v.leer('prestamo_vehiculo'), 'v_modelo')],
              ['anio', intval(prop(v.leer('prestamo_vehiculo'), 'v_ano'))],
              ['numeroSerieRegistro', null],
              [
                'lugarRegistro',
                PhpArray.de([
                  ['pais', null],
                  [
                    'entidadFederativa',
                    PhpArray.de([
                      ['clave', null],
                      ['valor', null],
                    ]),
                  ],
                ]),
              ],
            ]),
          );
        }
      }
      if (empty(v.silencioso('prestamoComoDato_vehiculo'))) {
        v.escribir('prestamoComoDato_vehiculo', PhpArray.lista([]));
        v.escribir(
          'prestamoComoDato_vehiculo',
          PhpArray.de([
            [
              'tipo',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ],
            ['marca', null],
            ['modelo', null],
            ['anio', null],
            ['numeroSerieRegistro', null],
            [
              'lugarRegistro',
              PhpArray.de([
                ['pais', null],
                [
                  'entidadFederativa',
                  PhpArray.de([
                    ['clave', null],
                    ['valor', null],
                  ]),
                ],
              ]),
            ],
          ]),
        );
      }
      if (empty(v.silencioso('prestamoComoDato_inmueble'))) {
        v.escribir('prestamoComoDato_inmueble', PhpArray.lista([]));
        v.escribir(
          'prestamoComoDato_inmueble',
          PhpArray.de([
            [
              'tipoInmueble',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ],
            [
              'domicilioMexico',
              PhpArray.de([
                ['calle', null],
                ['numeroExterior', null],
                ['numeroInterior', null],
                ['coloniaLocalidad', null],
                [
                  'municipioAlcaldia',
                  PhpArray.de([
                    ['clave', null],
                    ['valor', null],
                  ]),
                ],
                [
                  'entidadFederativa',
                  PhpArray.de([
                    ['clave', null],
                    ['valor', null],
                  ]),
                ],
                ['codigoPostal', null],
              ]),
            ],
            [
              'domicilioExtranjero',
              PhpArray.de([
                ['calle', null],
                ['numeroExterior', null],
                ['numeroInterior', null],
                ['ciudadLocalidad', null],
                ['estadoProvincia', null],
                ['pais', null],
                ['codigoPostal', null],
              ]),
            ],
          ]),
        );
      }
    }
    if (igual(count(prop(v.leer('title'), 'participacion_empresas')), 0)) {
      v.escribir('participacion_empresas', PhpArray.lista([]));
      v.escribir('aclaraciones_participacion_empresas', null);
      v.escribir('ninguno_participacion_empresas', true);
      v.escribirEn(
        'participacion_empresas',
        [undefined],
        PhpArray.de([
          ['tipoOperacion', null],
          ['tipoRelacion', null],
          ['nombreEmpresaSociedadAsociacion', null],
          ['rfc', null],
          ['porcentajeParticipacion', null],
          [
            'tipoParticipacion',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          ['recibeRemuneracion', false],
          [
            'montoMensual',
            PhpArray.de([
              ['valor', null],
              ['moneda', null],
            ]),
          ],
          [
            'ubicacion',
            PhpArray.de([
              ['pais', null],
              [
                'entidadFederativa',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
            ]),
          ],
          [
            'sector',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
        ]),
      );
    } else {
      v.escribir('participacion_empresas', PhpArray.lista([]));
      v.escribir('ninguno_participacion_empresas', false);
      v.escribir('aclaraciones_participacion_empresas', '');
      for (const [k14, x14] of recorrer(
        prop(v.leer('title'), 'participacion_empresas'),
      )) {
        void k14;
        v.escribir('parEmpresas', x14);
        if (igual(prop(v.leer('parEmpresas'), 'relacion_transmisores_id'), 1)) {
          if (igual(prop(v.leer('parEmpresas'), 'monto_mensual'), null)) {
            v.escribir('moneda', null);
          } else {
            v.escribir('moneda', 'MXN');
          }
          if (
            igual(prop(v.leer('parEmpresas'), 'relacion_transmisores_id'), null)
          ) {
            v.escribir('relacion', null);
          } else if (
            igual(prop(v.leer('parEmpresas'), 'relacion_transmisores_id'), 4) ||
            igual(prop(v.leer('parEmpresas'), 'relacion_transmisores_id'), 6)
          ) {
            v.escribir('relacion', 'PAREJA');
          } else {
            v.escribir('relacion', 'DEPENDIENTE_ECONOMICO');
          }
          v.escribir(
            'aclaraciones_participacion_empresas',
            concat(
              concat(v.leer('aclaraciones_participacion_empresas'), ' '),
              prop(v.leer('parEmpresas'), 'observaciones'),
            ),
          );
          if (
            igual(
              prop(prop(v.leer('parEmpresas'), 'tipoRespuesta'), 'respuesta'),
              'Sí',
            )
          ) {
            v.escribir('recibeRemuneracionEmpresas', true);
          } else {
            v.escribir('recibeRemuneracionEmpresas', false);
          }
          if (igual(prop(v.leer('parEmpresas'), 'entidad_id'), null)) {
            v.escribir('entidadEmpresaclave', null);
            v.escribir('entidadEmpresavalor', null);
          } else {
            v.escribir(
              'entidadEmpresaclave',
              prop(prop(v.leer('parEmpresas'), 'Entidad'), 'clave'),
            );
            v.escribir(
              'entidadEmpresavalor',
              prop(prop(v.leer('parEmpresas'), 'Entidad'), 'entidad'),
            );
          }
          if (
            igual(prop(v.leer('parEmpresas'), 'sector_productivo_id'), null)
          ) {
            v.escribir('sectorEmpresaclave', null);
            v.escribir('sectorEmpresavalor', null);
          } else {
            v.escribir(
              'sectorEmpresaclave',
              prop(prop(v.leer('parEmpresas'), 'tipoSector'), 'clave'),
            );
            v.escribir(
              'sectorEmpresavalor',
              prop(prop(v.leer('parEmpresas'), 'tipoSector'), 'valor'),
            );
          }
          v.escribirEn(
            'participacion_empresas',
            [undefined],
            PhpArray.de([
              [
                'tipoOperacion',
                prop(prop(v.leer('parEmpresas'), 'tipoOperaciones'), 'valor'),
              ],
              ['tipoRelacion', v.leer('relacion')],
              [
                'nombreEmpresaSociedadAsociacion',
                prop(v.leer('parEmpresas'), 'nombre_empresa'),
              ],
              ['rfc', prop(v.leer('parEmpresas'), 'rfc_empresa')],
              [
                'porcentajeParticipacion',
                intval(prop(v.leer('parEmpresas'), 'porcentaje')),
              ],
              [
                'tipoParticipacion',
                PhpArray.de([
                  [
                    'clave',
                    prop(
                      prop(v.leer('parEmpresas'), 'tipoParticipacion'),
                      'clave',
                    ),
                  ],
                  [
                    'valor',
                    prop(
                      prop(v.leer('parEmpresas'), 'tipoParticipacion'),
                      'valor',
                    ),
                  ],
                ]),
              ],
              ['recibeRemuneracion', v.leer('recibeRemuneracionEmpresas')],
              [
                'montoMensual',
                PhpArray.de([
                  [
                    'valor',
                    intval(prop(v.leer('parEmpresas'), 'monto_mensual')),
                  ],
                  ['moneda', v.leer('moneda')],
                ]),
              ],
              [
                'ubicacion',
                PhpArray.de([
                  [
                    'pais',
                    prop(prop(v.leer('parEmpresas'), 'lugarUbica'), 'clave'),
                  ],
                  [
                    'entidadFederativa',
                    PhpArray.de([
                      ['clave', v.leer('entidadEmpresaclave')],
                      ['valor', v.leer('entidadEmpresavalor')],
                    ]),
                  ],
                ]),
              ],
              [
                'sector',
                PhpArray.de([
                  ['clave', v.leer('sectorEmpresaclave')],
                  ['valor', v.leer('sectorEmpresavalor')],
                ]),
              ],
            ]),
          );
        }
      }
    }
    if (igual(count(prop(v.leer('title'), 'participacion')), 0)) {
      v.escribir('TomaDecisiones', PhpArray.lista([]));
      v.escribir('aclaraciones_tomaDecisiones', null);
      v.escribir('ninguno_TomaDecisiones', true);
      v.escribirEn(
        'TomaDecisiones',
        [undefined],
        PhpArray.de([
          ['tipoOperacion', null],
          ['tipoRelacion', null],
          [
            'tipoInstitucion',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          ['nombreInstitucion', null],
          ['rfc', null],
          ['puestoRol', null],
          ['fechaInicioParticipacion', null],
          ['recibeRemuneracion', false],
          [
            'montoMensual',
            PhpArray.de([
              ['valor', null],
              ['moneda', null],
            ]),
          ],
          [
            'ubicacion',
            PhpArray.de([
              ['pais', null],
              [
                'entidadFederativa',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
            ]),
          ],
        ]),
      );
    } else {
      v.escribir('TomaDecisiones', PhpArray.lista([]));
      v.escribir('ninguno_TomaDecisiones', false);
      v.escribir('aclaraciones_tomaDecisiones', null);
      for (const [k15, x15] of recorrer(
        prop(v.leer('title'), 'participacion'),
      )) {
        void k15;
        v.escribir('decision', x15);
        v.escribir(
          'aclaraciones_tomaDecisiones',
          concat(
            concat(v.leer('aclaraciones_tomaDecisiones'), ' '),
            prop(v.leer('decision'), 'aclaraciones'),
          ),
        );
        if (igual(prop(v.leer('decision'), 'remuneracion'), null)) {
          v.escribir('recibeRemuneracion', false);
        } else {
          if (igual(prop(v.leer('decision'), 'remuneracion'), 1)) {
            v.escribir('recibeRemuneracion', true);
          } else {
            v.escribir('recibeRemuneracion', false);
          }
        }
        if (igual(prop(v.leer('decision'), 'monto_mensual'), null)) {
          v.escribir('moneda', null);
          v.escribir('monto_mensual', null);
        } else {
          v.escribir('moneda', 'MXN');
          v.escribir(
            'monto_mensual',
            intval(prop(v.leer('decision'), 'monto_mensual')),
          );
        }
        if (igual(prop(v.leer('decision'), 'entidades_id'), null)) {
          v.escribir('entidadClaveDecisiones', null);
          v.escribir('entidadValorDecisiones', null);
        } else {
          v.escribir(
            'entidadClaveDecisiones',
            prop(prop(v.leer('decision'), 'Entidades'), 'clave'),
          );
          v.escribir(
            'entidadValorDecisiones',
            prop(prop(v.leer('decision'), 'Entidades'), 'entidad'),
          );
        }
        v.escribirEn(
          'TomaDecisiones',
          [undefined],
          PhpArray.de([
            [
              'tipoOperacion',
              prop(prop(v.leer('decision'), 'tipo_operacion'), 'valor'),
            ],
            [
              'tipoRelacion',
              prop(prop(v.leer('decision'), 'tipoRelaciones'), 'valor'),
            ],
            [
              'tipoInstitucion',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ],
            ['nombreInstitucion', null],
            ['rfc', null],
            ['puestoRol', prop(v.leer('decision'), 'puesto_rol')],
            [
              'fechaInicioParticipacion',
              prop(v.leer('decision'), 'fecha_inicio'),
            ],
            ['recibeRemuneracion', v.leer('recibeRemuneracion')],
            [
              'montoMensual',
              PhpArray.de([
                ['valor', v.leer('monto_mensual')],
                ['moneda', v.leer('moneda')],
              ]),
            ],
            [
              'ubicacion',
              PhpArray.de([
                [
                  'pais',
                  prop(prop(v.leer('decision'), 'LugarUbicaciones'), 'clave'),
                ],
                [
                  'entidadFederativa',
                  PhpArray.de([
                    ['clave', v.leer('entidadClaveDecisiones')],
                    ['valor', v.leer('entidadValorDecisiones')],
                  ]),
                ],
              ]),
            ],
          ]),
        );
      }
    }
    if (igual(count(prop(v.leer('title'), 'apoyo_beneficio')), 0)) {
      v.escribir('apoyos', PhpArray.lista([]));
      v.escribir('ninguno_apoyo', true);
      v.escribir('aclaraciones_apoyo', null);
      v.escribirEn(
        'apoyos',
        [undefined],
        PhpArray.de([
          ['tipoOperacion', null],
          ['tipoPersona', null],
          [
            'beneficiarioPrograma',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          ['nombrePrograma', null],
          ['institucionOtorgante', null],
          ['nivelOrdenGobierno', null],
          [
            'tipoApoyo',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          ['formaRecepcion', null],
          [
            'montoApoyoMensual',
            PhpArray.de([
              ['valor', null],
              ['moneda', null],
            ]),
          ],
          ['especifiqueApoyo', null],
        ]),
      );
    } else {
      v.escribir('apoyos', PhpArray.lista([]));
      v.escribir('ninguno_apoyo', false);
      v.escribir('aclaraciones_apoyo', null);
      for (const [k16, x16] of recorrer(
        prop(v.leer('title'), 'apoyo_beneficio'),
      )) {
        void k16;
        v.escribir('apoyo', x16);
        v.escribir('monto_mensual', null);
        v.escribir(
          'aclaraciones_apoyo',
          concat(
            concat(v.leer('aclaraciones_apoyo'), ' '),
            prop(v.leer('apoyo'), 'aclaraciones_observaciones'),
          ),
        );
        if (igual(prop(v.leer('apoyo'), 'monto_mensual'), null)) {
          v.escribir('moneda', null);
        } else {
          if (igual(prop(v.leer('apoyo'), 'tipo_de_moneda_id'), null)) {
            v.escribir('moneda', null);
            v.escribir('monto_mensual', null);
          } else {
            v.escribir(
              'moneda',
              prop(prop(v.leer('apoyo'), 'tipoMoneda'), 'clave'),
            );
            v.escribir(
              'monto_mensual',
              intval(prop(v.leer('apoyo'), 'monto_mensual')),
            );
          }
        }
        v.escribirEn(
          'apoyos',
          [undefined],
          PhpArray.de([
            [
              'tipoOperacion',
              prop(prop(v.leer('apoyo'), 'tipoOperaciones'), 'valor'),
            ],
            ['tipoPersona', null],
            [
              'beneficiarioPrograma',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ],
            ['nombrePrograma', prop(v.leer('apoyo'), 'nombre_programa')],
            [
              'institucionOtorgante',
              prop(v.leer('apoyo'), 'nombre_institucion'),
            ],
            [
              'nivelOrdenGobierno',
              prop(prop(v.leer('apoyo'), 'nivelGobierno'), 'valor'),
            ],
            [
              'tipoApoyo',
              PhpArray.de([
                ['clave', prop(prop(v.leer('apoyo'), 'tipoApoyo'), 'clave')],
                ['valor', prop(prop(v.leer('apoyo'), 'tipoApoyo'), 'valor')],
              ]),
            ],
            [
              'formaRecepcion',
              prop(prop(v.leer('apoyo'), 'formaRecepcion'), 'valor'),
            ],
            [
              'montoApoyoMensual',
              PhpArray.de([
                ['valor', v.leer('monto_mensual')],
                ['moneda', v.leer('moneda')],
              ]),
            ],
            ['especifiqueApoyo', prop(v.leer('apoyo'), 'especifique_apoyo')],
          ]),
        );
      }
    }
    if (igual(count(prop(v.leer('title'), 'representacion')), 0)) {
      v.escribir('representacion', PhpArray.lista([]));
      v.escribir('aclaraciones_presentacion', null);
      v.escribir('ninguno_representacion', true);
      v.escribirEn(
        'representacion',
        [undefined],
        PhpArray.de([
          ['tipoOperacion', null],
          ['tipoRelacion', null],
          ['tipoRepresentacion', null],
          ['fechaInicioRepresentacion', null],
          ['tipoPersona', null],
          ['nombreRazonSocial', null],
          ['rfc', null],
          ['recibeRemuneracion', false],
          [
            'montoMensual',
            PhpArray.de([
              ['valor', null],
              ['moneda', null],
            ]),
          ],
          [
            'ubicacion',
            PhpArray.de([
              ['pais', null],
              [
                'entidadFederativa',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
            ]),
          ],
          [
            'sector',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
        ]),
      );
    } else {
      v.escribir('representacion', PhpArray.lista([]));
      v.escribir('ninguno_representacion', false);
      v.escribir('aclaraciones_presentacion', null);
      for (const [k17, x17] of recorrer(
        prop(v.leer('title'), 'representacion'),
      )) {
        void k17;
        v.escribir('repre', x17);
        v.escribir(
          'aclaraciones_presentacion',
          concat(
            concat(v.leer('aclaraciones_presentacion'), ' '),
            prop(v.leer('repre'), 'observaciones'),
          ),
        );
        if (igual(prop(v.leer('repre'), 'respuesta_id'), 1)) {
          v.escribir('remuneracion', true);
        } else {
          v.escribir('remuneracion', false);
        }
        if (igual(prop(v.leer('repre'), 'monto_mensual'), null)) {
          v.escribir('moneda', null);
          v.escribir('monto_mensual', null);
        } else {
          v.escribir('moneda', 'MXN');
          v.escribir(
            'monto_mensual',
            intval(prop(v.leer('repre'), 'monto_mensual')),
          );
        }
        if (
          igual(
            prop(prop(v.leer('repre'), 'tipoRegimen'), 'valor'),
            'PERSONA FÍSICA',
          )
        ) {
          v.escribir('tipoPersonaRepresentacion', null);
          v.escribir('nombreRazonSocialReo', null);
        } else {
          v.escribir('tipoPersonaRepresentacion', 'MORAL');
          v.escribir(
            'nombreRazonSocialReo',
            prop(v.leer('repre'), 'nombre_representante'),
          );
        }
        if (igual(prop(v.leer('repre'), 'entidades_id'), null)) {
          v.escribir('repreEntidadClave', null);
          v.escribir('repreEntidadValor', null);
        } else {
          v.escribir(
            'repreEntidadClave',
            prop(prop(v.leer('repre'), 'entidades'), 'clave'),
          );
          v.escribir(
            'repreEntidadValor',
            prop(prop(v.leer('repre'), 'entidades'), 'entidad'),
          );
        }
        v.escribirEn(
          'representacion',
          [undefined],
          PhpArray.de([
            [
              'tipoOperacion',
              prop(prop(v.leer('repre'), 'tipoOperaciones'), 'valor'),
            ],
            ['tipoRelacion', null],
            [
              'tipoRepresentacion',
              prop(prop(v.leer('repre'), 'tipotipoParticipaciones'), 'valor'),
            ],
            [
              'fechaInicioRepresentacion',
              prop(v.leer('repre'), 'fecha_representacion'),
            ],
            ['tipoPersona', v.leer('tipoPersonaRepresentacion')],
            ['nombreRazonSocial', v.leer('nombreRazonSocialReo')],
            ['rfc', null],
            ['recibeRemuneracion', v.leer('remuneracion')],
            [
              'montoMensual',
              PhpArray.de([
                ['valor', v.leer('monto_mensual')],
                ['moneda', v.leer('moneda')],
              ]),
            ],
            [
              'ubicacion',
              PhpArray.de([
                [
                  'pais',
                  prop(prop(v.leer('repre'), 'lugarUbicacion'), 'clave'),
                ],
                [
                  'entidadFederativa',
                  PhpArray.de([
                    ['clave', v.leer('repreEntidadClave')],
                    ['valor', v.leer('repreEntidadValor')],
                  ]),
                ],
              ]),
            ],
            [
              'sector',
              PhpArray.de([
                ['clave', prop(prop(v.leer('repre'), 'tipoSector'), 'clave')],
                ['valor', prop(prop(v.leer('repre'), 'tipoSector'), 'valor')],
              ]),
            ],
          ]),
        );
      }
    }
    if (igual(count(prop(v.leer('title'), 'clientes')), 0)) {
      v.escribir('clientesPrincipales', PhpArray.lista([]));
      v.escribir('aclaraciones_clientes', null);
      v.escribir('ninguno_clientesPrincipales', true);
      v.escribirEn(
        'clientesPrincipales',
        [undefined],
        PhpArray.de([
          ['tipoOperacion', null],
          ['realizaActividadLucrativa', false],
          ['tipoRelacion', null],
          [
            'empresa',
            PhpArray.de([
              ['nombreEmpresaServicio', null],
              ['rfc', null],
            ]),
          ],
          [
            'clientePrincipal',
            PhpArray.de([
              ['tipoPersona', null],
              ['nombreRazonSocial', null],
              ['rfc', null],
            ]),
          ],
          [
            'sector',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          [
            'montoAproximadoGanancia',
            PhpArray.de([
              ['valor', null],
              ['moneda', null],
            ]),
          ],
          [
            'ubicacion',
            PhpArray.de([
              ['pais', null],
              [
                'entidadFederativa',
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ],
            ]),
          ],
        ]),
      );
    } else {
      v.escribir('clientesPrincipales', PhpArray.lista([]));
      v.escribir('ninguno_clientesPrincipales', false);
      v.escribir('aclaraciones_clientes', null);
      for (const [k18, x18] of recorrer(prop(v.leer('title'), 'clientes'))) {
        void k18;
        v.escribir('cliente', x18);
        v.escribir(
          'aclaraciones_clientes',
          concat(
            concat(v.leer('aclaraciones_clientes'), ' '),
            prop(v.leer('cliente'), 'aclaraciones'),
          ),
        );
        v.escribir('tipoPersonaCliente', null);
        if (igual(prop(v.leer('cliente'), 'regimen_fiscal_id'), null)) {
          v.escribir('tipoPersona_cliPri', null);
        } else {
          if (
            igual(
              prop(prop(v.leer('cliente'), 'RegimenFiscal'), 'valor'),
              'PERSONA FÍSICA',
            )
          ) {
            v.escribir('tipoPersona_cliPri', null);
          } else {
            v.escribir(
              'tipoPersona_cliPri',
              prop(v.leer('cliente'), 'nombre_cliente'),
            );
          }
        }
        if (igual(prop(v.leer('cliente'), 'sectores_id'), null)) {
          v.escribir('cliente_sector_clave', null);
          v.escribir('cliente_sector_valor', null);
        } else {
          v.escribir(
            'cliente_sector_clave',
            prop(prop(v.leer('cliente'), 'sectores'), 'clave'),
          );
          v.escribir(
            'cliente_sector_valor',
            prop(prop(v.leer('cliente'), 'sectores'), 'valor'),
          );
        }
        if (igual(prop(v.leer('cliente'), 'lugar_donde_resides_id'), null)) {
          v.escribir('cliente_ubicacion', null);
        } else {
          v.escribir(
            'cliente_ubicacion',
            prop(prop(v.leer('cliente'), 'lugarDondeReside'), 'clave'),
          );
        }
        if (igual(prop(v.leer('cliente'), 'entidades_id'), null)) {
          v.escribir('cliente_entidad_clave', null);
          v.escribir('cliente_entidad_valor', null);
        } else {
          v.escribir(
            'cliente_entidad_clave',
            prop(prop(v.leer('cliente'), 'Entidades'), 'clave'),
          );
          v.escribir(
            'cliente_entidad_valor',
            prop(prop(v.leer('cliente'), 'Entidades'), 'entidad'),
          );
        }
        if (
          igual(prop(prop(v.leer('cliente'), 'Respuesta'), 'respuesta'), 'Sí')
        ) {
          v.escribir('realizaActividadLucrativaClientes', true);
        } else {
          v.escribir('realizaActividadLucrativaClientes', false);
        }
        if (igual(prop(v.leer('cliente'), 'monto_beneficio'), null)) {
          v.escribir('monto_beneficio', null);
          v.escribir('moneda', null);
        } else {
          v.escribir(
            'monto_beneficio',
            intval(prop(v.leer('cliente'), 'monto_beneficio')),
          );
          v.escribir('moneda', 'MXN');
        }
        v.escribirEn(
          'clientesPrincipales',
          [undefined],
          PhpArray.de([
            [
              'tipoOperacion',
              prop(prop(v.leer('cliente'), 'tipoOperacion'), 'valor'),
            ],
            [
              'realizaActividadLucrativa',
              v.leer('realizaActividadLucrativaClientes'),
            ],
            ['tipoRelacion', null],
            [
              'empresa',
              PhpArray.de([
                [
                  'nombreEmpresaServicio',
                  prop(v.leer('cliente'), 'nombre_empresa'),
                ],
                ['rfc', prop(v.leer('cliente'), 'rfc')],
              ]),
            ],
            [
              'clientePrincipal',
              PhpArray.de([
                ['tipoPersona', null],
                ['nombreRazonSocial', v.leer('tipoPersona_cliPri')],
                ['rfc', null],
              ]),
            ],
            [
              'sector',
              PhpArray.de([
                ['clave', v.leer('cliente_sector_clave')],
                ['valor', v.leer('cliente_sector_valor')],
              ]),
            ],
            [
              'montoAproximadoGanancia',
              PhpArray.de([
                ['valor', v.leer('monto_beneficio')],
                ['moneda', v.leer('moneda')],
              ]),
            ],
            [
              'ubicacion',
              PhpArray.de([
                ['pais', v.leer('cliente_ubicacion')],
                [
                  'entidadFederativa',
                  PhpArray.de([
                    ['clave', v.leer('cliente_entidad_clave')],
                    ['valor', v.leer('cliente_entidad_valor')],
                  ]),
                ],
              ]),
            ],
          ]),
        );
      }
    }
    if (igual(count(prop(v.leer('title'), 'beneficios_privados')), 0)) {
      v.escribir('beneficiosPrivados', PhpArray.lista([]));
      v.escribir('ninguno_beneficiosPrivados', true);
      v.escribir('aclaraciones_beneficios', null);
      v.escribirEn(
        'beneficiosPrivados',
        [undefined],
        PhpArray.de([
          ['tipoOperacion', null],
          ['tipoPersona', null],
          [
            'tipoBeneficio',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          [
            'beneficiario',
            PhpArray.lista([
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ]),
          ],
          [
            'otorgante',
            PhpArray.de([
              ['tipoPersona', null],
              ['nombreRazonSocial', null],
              ['rfc', null],
            ]),
          ],
          ['formaRecepcion', null],
          ['especifiqueBeneficio', null],
          [
            'montoMensualAproximado',
            PhpArray.de([
              ['valor', null],
              ['moneda', null],
            ]),
          ],
          [
            'sector',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
        ]),
      );
    } else {
      v.escribir('beneficiosPrivados', PhpArray.lista([]));
      v.escribir('ninguno_beneficiosPrivados', false);
      v.escribir('aclaraciones_beneficios', null);
      for (const [k19, x19] of recorrer(
        prop(v.leer('title'), 'beneficios_privados'),
      )) {
        void k19;
        v.escribir('beneficios', x19);
        v.escribir(
          'aclaraciones_beneficios',
          concat(
            concat(v.leer('aclaraciones_beneficios'), ' '),
            prop(v.leer('beneficios'), 'aclaraciones'),
          ),
        );
        if (igual(prop(v.leer('beneficios'), 'otorgante_id'), 1)) {
          v.escribir('tipoOtorgante', null);
          v.escribir('nombreRazonSocial', null);
          v.escribir('rfc_otor', null);
        } else {
          v.escribir('tipoOtorgante', null);
          v.escribir(
            'nombreRazonSocial',
            prop(v.leer('beneficios'), 'razon_social_otorgante'),
          );
          v.escribir('rfc_otor', null);
        }
        if (igual(prop(v.leer('beneficios'), 'monto_mensual'), null)) {
          v.escribir('valor', null);
          v.escribir('moneda', null);
        } else {
          v.escribir(
            'valor',
            intval(prop(v.leer('beneficios'), 'monto_mensual')),
          );
          v.escribir('moneda', 'MNX');
        }
        v.escribirEn(
          'beneficiosPrivados',
          [undefined],
          PhpArray.de([
            ['tipoOperacion', prop(v.leer('beneficios'), 'tipoOperacion')],
            ['tipoPersona', null],
            [
              'tipoBeneficio',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ],
            [
              'beneficiario',
              PhpArray.lista([
                PhpArray.de([
                  ['clave', null],
                  ['valor', null],
                ]),
              ]),
            ],
            [
              'otorgante',
              PhpArray.de([
                ['tipoPersona', v.leer('tipoOtorgante')],
                ['nombreRazonSocial', v.leer('nombreRazonSocial')],
                ['rfc', v.leer('rfc_otor')],
              ]),
            ],
            [
              'formaRecepcion',
              prop(prop(v.leer('beneficios'), 'formaRecepcion'), 'valor'),
            ],
            ['especifiqueBeneficio', prop(v.leer('beneficios'), 'especie')],
            [
              'montoMensualAproximado',
              PhpArray.de([
                ['valor', v.leer('valor')],
                ['moneda', v.leer('moneda')],
              ]),
            ],
            [
              'sector',
              PhpArray.de([
                [
                  'clave',
                  prop(prop(v.leer('beneficios'), 'sectoresP'), 'clave'),
                ],
                [
                  'valor',
                  prop(prop(v.leer('beneficios'), 'sectoresP'), 'valor'),
                ],
              ]),
            ],
          ]),
        );
      }
    }
    if (igual(count(prop(v.leer('title'), 'fideicomisos')), 0)) {
      v.escribir('fideicomisos', PhpArray.lista([]));
      v.escribir('ninguno_fideicomisos', true);
      v.escribir('aclaraciones_fideicomisos', null);
      v.escribirEn(
        'fideicomisos',
        [undefined],
        PhpArray.de([
          ['tipoOperacion', null],
          ['tipoRelacion', null],
          ['tipoFideicomiso', null],
          ['tipoParticipacion', null],
          ['rfcFideicomiso', null],
          [
            'fideicomitente',
            PhpArray.de([
              ['tipoPersona', null],
              ['nombreRazonSocial', null],
              ['rfc', null],
            ]),
          ],
          [
            'fiduciario',
            PhpArray.de([
              ['nombreRazonSocial', null],
              ['rfc', null],
            ]),
          ],
          [
            'fideicomisario',
            PhpArray.de([
              ['tipoPersona', null],
              ['nombreRazonSocial', null],
              ['rfc', null],
            ]),
          ],
          [
            'sector',
            PhpArray.de([
              ['clave', null],
              ['valor', null],
            ]),
          ],
          ['extranjero', null],
        ]),
      );
    } else {
      v.escribir('fideicomisos', PhpArray.lista([]));
      v.escribir('ninguno_fideicomisos', false);
      v.escribir('aclaraciones_fideicomisos', null);
      for (const [k20, x20] of recorrer(
        prop(v.leer('title'), 'fideicomisos'),
      )) {
        void k20;
        v.escribir('fideicomiso', x20);
        v.escribir(
          'aclaraciones_fideicomisos',
          concat(
            concat(v.leer('aclaraciones_fideicomisos'), ' '),
            prop(v.leer('fideicomiso'), 'aclaraciones'),
          ),
        );
        if (igual(prop(v.leer('fideicomiso'), 'tipo_persona_fideicomiso'), 1)) {
          v.escribir('tipoPersonaFideicomiso', null);
          v.escribir('nombreFideicomiso', null);
          v.escribir('rfcFideicomiso', null);
        } else {
          v.escribir('tipoPersonaFideicomiso', 'MORAL');
          v.escribir(
            'nombreFideicomiso',
            prop(v.leer('fideicomiso'), 'nombre_persona_moral'),
          );
          v.escribir(
            'rfcFideicomiso',
            prop(v.leer('fideicomiso'), 'rfc_persona_moral'),
          );
        }
        if (
          igual(prop(v.leer('fideicomiso'), 'tipo_persona_fideicomitente'), 1)
        ) {
          v.escribir('tipoPersonafideicomitente', null);
          v.escribir('nombrefideicomitente', null);
          v.escribir('rfcfideicomitente', null);
        } else {
          v.escribir('tipoPersonafideicomitente', null);
          v.escribir(
            'nombrefideicomitente',
            prop(v.leer('fideicomiso'), 'nombre_fideicomitente_moral'),
          );
          v.escribir('rfcfideicomitente', null);
        }
        if (igual(prop(v.leer('fideicomiso'), 'tipo_persona_fiduciario'), 1)) {
          v.escribir('tipoPersonafiduciario', 'FISICA');
          v.escribir(
            'nombrefiduciario',
            prop(v.leer('fideicomiso'), 'nombre_fiduciario_fisica'),
          );
          v.escribir(
            'rfcfiduciario',
            prop(v.leer('fideicomiso'), 'rfc_fiduciario_fisica'),
          );
        } else {
          v.escribir('tipoPersonafiduciario', 'MORAL');
          v.escribir(
            'nombrefiduciario',
            prop(v.leer('fideicomiso'), 'nombre_fiduciario_moral'),
          );
          v.escribir(
            'rfcfiduciario',
            prop(v.leer('fideicomiso'), 'rfc_fiduciario_moral'),
          );
        }
        if (
          igual(prop(v.leer('fideicomiso'), 'tipo_persona_fideicomisario'), 1)
        ) {
          v.escribir('tipoPersonafideicomisario', null);
          v.escribir('nombrefideicomisario', null);
          v.escribir('rfcfideicomisario', null);
        } else {
          v.escribir('tipoPersonafideicomisario', null);
          v.escribir(
            'nombrefideicomisario',
            prop(v.leer('fideicomiso'), 'nombre_fideicomisario_moral'),
          );
          v.escribir('rfcfideicomisario', null);
        }
        v.escribirEn(
          'fideicomisos',
          [undefined],
          PhpArray.de([
            ['tipoOperacion', prop(v.leer('fideicomiso'), 'tipoOperacion')],
            ['tipoRelacion', null],
            [
              'tipoFideicomiso',
              prop(prop(v.leer('fideicomiso'), 'tipoFideicomisos'), 'valor'),
            ],
            [
              'tipoParticipacion',
              prop(
                prop(v.leer('fideicomiso'), 'tipoParticipacionFideicomisos'),
                'valor',
              ),
            ],
            ['rfcFideicomiso', v.leer('rfcFideicomiso')],
            [
              'fideicomitente',
              PhpArray.de([
                ['tipoPersona', null],
                ['nombreRazonSocial', v.leer('nombrefideicomitente')],
                ['rfc', null],
              ]),
            ],
            [
              'fiduciario',
              PhpArray.de([
                ['nombreRazonSocial', v.leer('nombrefiduciario')],
                ['rfc', v.leer('rfcfiduciario')],
              ]),
            ],
            [
              'fideicomisario',
              PhpArray.de([
                ['tipoPersona', null],
                ['nombreRazonSocial', v.leer('nombrefideicomisario')],
                ['rfc', null],
              ]),
            ],
            [
              'sector',
              PhpArray.de([
                [
                  'clave',
                  prop(prop(v.leer('fideicomiso'), 'sectores'), 'clave'),
                ],
                [
                  'valor',
                  prop(prop(v.leer('fideicomiso'), 'sectores'), 'valor'),
                ],
              ]),
            ],
            ['extranjero', null],
          ]),
        );
      }
    }
    v.escribir(
      'pareja',
      PhpArray.de([
        ['ninguno', true],
        ['tipoOperacion', null],
        ['nombre', null],
        ['primerApellido', null],
        ['segundoApellido', null],
        ['fechaNacimiento', null],
        ['rfc', null],
        ['relacionConDeclarante', null],
        ['ciudadanoExtranjero', false],
        ['curp', null],
        ['esDependienteEconomico', false],
        ['habitaDomicilioDeclarante', false],
        ['lugarDondeReside', null],
        [
          'domicilioMexico',
          PhpArray.de([
            ['calle', null],
            ['numeroExterior', null],
            ['numeroInterior', null],
            ['coloniaLocalidad', null],
            [
              'municipioAlcaldia',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ],
            [
              'entidadFederativa',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ],
            ['codigoPostal', null],
          ]),
        ],
        [
          'domicilioExtranjero',
          PhpArray.de([
            ['calle', null],
            ['numeroExterior', null],
            ['numeroInterior', null],
            ['ciudadLocalidad', null],
            ['estadoProvincia', null],
            ['pais', null],
            ['codigoPostal', null],
          ]),
        ],
        [
          'actividadLaboral',
          PhpArray.de([
            ['clave', null],
            ['valor', null],
          ]),
        ],
        [
          'actividadLaboralSectorPublico',
          PhpArray.de([
            ['nivelOrdenGobierno', null],
            ['ambitoPublico', null],
            ['nombreEntePublico', null],
            ['areaAdscripcion', null],
            ['empleoCargoComision', null],
            ['funcionPrincipal', null],
            [
              'salarioMensualNeto',
              PhpArray.de([
                ['valor', null],
                ['moneda', null],
              ]),
            ],
            ['fechaIngreso', null],
          ]),
        ],
        [
          'actividadLaboralSectorPrivadoOtro',
          PhpArray.de([
            ['nombreEmpresaSociedadAsociacion', null],
            ['empleoCargoComision', null],
            ['rfc', null],
            ['fechaIngreso', null],
            [
              'sector',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ],
            [
              'salarioMensualNeto',
              PhpArray.de([
                ['valor', null],
                ['moneda', null],
              ]),
            ],
            ['proveedorContratistaGobierno', false],
            [
              'sector',
              PhpArray.de([
                ['clave', null],
                ['valor', null],
              ]),
            ],
          ]),
        ],
        ['aclaracionesObservaciones', null],
      ]),
    );
    if (distinto(prop(v.leer('title'), 'datos_empleo_declarante'), null)) {
      v.escribir('ninguno_datos_empleo_declarante', false);
      if (
        igual(
          prop(
            prop(v.leer('title'), 'datos_empleo_declarante'),
            'nivel_gobierno_id',
          ),
          null,
        )
      ) {
        v.escribir('nivelOrdenGobierno_declarante', null);
      } else {
        v.escribir(
          'nivelOrdenGobierno_declarante',
          prop(
            prop(
              prop(v.leer('title'), 'datos_empleo_declarante'),
              'nivel_gobierno',
            ),
            'valor',
          ),
        );
      }
      if (
        igual(
          prop(
            prop(v.leer('title'), 'datos_empleo_declarante'),
            'ambito_publico_id',
          ),
          null,
        )
      ) {
        v.escribir('ambitoPublico_declarante', null);
      } else {
        v.escribir(
          'ambitoPublico_declarante',
          prop(
            prop(
              prop(v.leer('title'), 'datos_empleo_declarante'),
              'ambito_publico',
            ),
            'valor',
          ),
        );
      }
      if (
        igual(
          prop(prop(v.leer('title'), 'datos_empleo_declarante'), 'honorarios'),
          1,
        )
      ) {
        v.escribir('honorariosDeclarante', true);
      } else {
        v.escribir('honorariosDeclarante', false);
      }
      if (
        igual(
          prop(prop(v.leer('title'), 'servidor_publico'), 'tipo_dependencia'),
          1,
        )
      ) {
        v.escribir(
          'adscripcionDeclarante',
          'Secretaría de Asuntos Parlamentarios',
        );
      } else {
        if (
          igual(
            prop(prop(v.leer('title'), 'servidor_publico'), 'tipo_dependencia'),
            2,
          )
        ) {
          v.escribir(
            'adscripcionDeclarante',
            'Órgano Superior de Fiscalización',
          );
        } else {
          if (
            igual(
              prop(
                prop(v.leer('title'), 'servidor_publico'),
                'tipo_dependencia',
              ),
              3,
            )
          ) {
            v.escribir(
              'adscripcionDeclarante',
              'Secretaría de Administración y Finanzas',
            );
          } else {
            if (
              igual(
                prop(
                  prop(v.leer('title'), 'servidor_publico'),
                  'tipo_dependencia',
                ),
                4,
              )
            ) {
              v.escribir(
                'adscripcionDeclarante',
                'Dirección General de Comunicación Social',
              );
            } else {
              if (
                igual(
                  prop(
                    prop(v.leer('title'), 'servidor_publico'),
                    'tipo_dependencia',
                  ),
                  5,
                )
              ) {
                v.escribir('adscripcionDeclarante', 'Contraloría');
              } else {
                if (
                  igual(
                    prop(
                      prop(v.leer('title'), 'servidor_publico'),
                      'tipo_dependencia',
                    ),
                    6,
                  )
                ) {
                  v.escribir(
                    'adscripcionDeclarante',
                    'Instituto de Estudios Legislativos',
                  );
                } else {
                  if (
                    igual(
                      prop(
                        prop(v.leer('title'), 'servidor_publico'),
                        'tipo_dependencia',
                      ),
                      7,
                    )
                  ) {
                    v.escribir('adscripcionDeclarante', 'U. de Información');
                  } else {
                    if (
                      igual(
                        prop(
                          prop(v.leer('title'), 'servidor_publico'),
                          'tipo_dependencia',
                        ),
                        8,
                      )
                    ) {
                      v.escribir('adscripcionDeclarante', 'Legislatura');
                    }
                  }
                }
              }
            }
          }
        }
      }
      if (
        igual(prop(v.leer('title'), 'tipo_movimiento_id'), 1) ||
        igual(prop(v.leer('title'), 'tipo_movimiento_id'), 2) ||
        igual(prop(v.leer('title'), 'tipo_movimiento_id'), 4)
      ) {
        v.escribir(
          'datos_empleo_declarante',
          PhpArray.de([
            [
              'tipoOperacion',
              prop(
                prop(
                  prop(v.leer('title'), 'datos_empleo_declarante'),
                  'tipoOperaciones',
                ),
                'valor',
              ),
            ],
            ['nivelOrdenGobierno', 'ESTATAL'],
            ['ambitoPublico', 'LEGISLATIVO'],
            ['nombreEntePublico', 'PODER LEGISLATIVO'],
            ['areaAdscripcion', v.leer('adscripcionDeclarante')],
            [
              'empleoCargoComision',
              prop(prop(v.leer('title'), 'servidor_publico'), 'cargo'),
            ],
            ['contratadoPorHonorarios', v.leer('honorariosDeclarante')],
            [
              'nivelEmpleoCargoComision',
              prop(prop(v.leer('title'), 'servidor_publico'), 'nivel_cargo'),
            ],
            [
              'funcionPrincipal',
              prop(
                prop(v.leer('title'), 'datos_empleo_declarante'),
                'funcion_principal',
              ),
            ],
            [
              'fechaTomaPosesion',
              prop(prop(v.leer('title'), 'servidor_publico'), 'fecha_inicio'),
            ],
            [
              'telefonoOficina',
              PhpArray.de([
                [
                  'telefono',
                  prop(
                    prop(v.leer('title'), 'datos_empleo_declarante'),
                    'telefono_oficina',
                  ),
                ],
                [
                  'extension',
                  prop(
                    prop(v.leer('title'), 'datos_empleo_declarante'),
                    'extension',
                  ),
                ],
              ]),
            ],
            [
              'domicilioMexico',
              PhpArray.de([
                [
                  'calle',
                  prop(
                    prop(v.leer('title'), 'datos_empleo_declarante'),
                    'calle',
                  ),
                ],
                [
                  'numeroExterior',
                  prop(
                    prop(v.leer('title'), 'datos_empleo_declarante'),
                    'numero_exterior',
                  ),
                ],
                [
                  'numeroInterior',
                  prop(
                    prop(v.leer('title'), 'datos_empleo_declarante'),
                    'numero_interior_piso',
                  ),
                ],
                [
                  'coloniaLocalidad',
                  prop(
                    prop(v.leer('title'), 'datos_empleo_declarante'),
                    'colonia_localidad',
                  ),
                ],
                [
                  'municipioAlcaldia',
                  PhpArray.de([
                    [
                      'clave',
                      prop(
                        prop(
                          prop(v.leer('title'), 'datos_empleo_declarante'),
                          'municipios',
                        ),
                        'clave',
                      ),
                    ],
                    [
                      'valor',
                      prop(
                        prop(
                          prop(v.leer('title'), 'datos_empleo_declarante'),
                          'municipios',
                        ),
                        'municipio',
                      ),
                    ],
                  ]),
                ],
                [
                  'entidadFederativa',
                  PhpArray.de([
                    [
                      'clave',
                      prop(
                        prop(
                          prop(v.leer('title'), 'datos_empleo_declarante'),
                          'entidades',
                        ),
                        'clave',
                      ),
                    ],
                    [
                      'valor',
                      prop(
                        prop(
                          prop(v.leer('title'), 'datos_empleo_declarante'),
                          'entidades',
                        ),
                        'entidad',
                      ),
                    ],
                  ]),
                ],
                [
                  'codigoPostal',
                  prop(
                    prop(v.leer('title'), 'datos_empleo_declarante'),
                    'codigo_postal',
                  ),
                ],
              ]),
            ],
            [
              'domicilioExtranjero',
              PhpArray.de([
                ['calle', null],
                ['numeroExterior', null],
                ['numeroInterior', null],
                ['ciudadLocalidad', null],
                ['estadoProvincia', null],
                ['pais', null],
                ['codigoPostal', null],
              ]),
            ],
            [
              'aclaracionesObservaciones',
              prop(
                prop(v.leer('title'), 'datos_empleo_declarante'),
                'aclaraciones',
              ),
            ],
          ]),
        );
      } else {
        if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 3)) {
          if (
            igual(
              prop(
                prop(v.leer('title'), 'datos_empleo_declarante'),
                'respuesta_id',
              ),
              1,
            )
          ) {
            v.escribir('cuentaConOtroCargoPublico', true);
            v.escribir(
              'empleoOtro',
              prop(
                prop(v.leer('title'), 'datos_empleo_declarante'),
                'experiencia_laboral',
              ),
            );
            if (igual(v.leer('empleoOtro'), null)) {
              v.escribir('cuentaConOtroCargoPublico', false);
              v.escribir('otroNivelOrden', null);
              v.escribir('otroAmbitoPub', null);
              v.escribir('nombreEntePublicoOtro', null);
              v.escribir('areaAdscripcionOtro', null);
              v.escribir('empleoCargoComisionOtro', null);
              v.escribir('contratadoPorHonorariosOtro', null);
              v.escribir('nivelEmpleoCargoComisionOtro', null);
              v.escribir('funcionPrincipalOtro', null);
              v.escribir('fechaTomaPosesionOtro', null);
              v.escribir('telefonoOficinaOtro', null);
              v.escribir('extensionOtro', null);
              v.escribir(
                'otroEmpleoDomicilioMexico',
                PhpArray.de([
                  ['calle', null],
                  ['numeroExterior', null],
                  ['numeroInterior', null],
                  ['coloniaLocalidad', null],
                  [
                    'municipioAlcaldia',
                    PhpArray.de([
                      ['clave', null],
                      ['valor', null],
                    ]),
                  ],
                  [
                    'entidadFederativa',
                    PhpArray.de([
                      ['clave', null],
                      ['valor', null],
                    ]),
                  ],
                  ['codigoPostal', null],
                ]),
              );
              v.escribir(
                'otroEmpleoDomicilioExtranjero',
                PhpArray.de([
                  ['calle', ''],
                  ['numeroExterior', null],
                  ['numeroInterior', null],
                  ['ciudadLocalidad', null],
                  ['estadoProvincia', null],
                  ['pais', null],
                  ['codigoPostal', null],
                ]),
              );
              v.escribir('otroEmpleoAclaraciones', null);
            } else {
              if (
                igual(
                  prop(v.leer('empleoOtro'), 'nivel_orden_gobierno_id'),
                  null,
                )
              ) {
                v.escribir('otroNivelOrden', null);
              } else {
                v.escribir(
                  'otroNivelOrden',
                  prop(
                    prop(v.leer('empleoOtro'), 'Nivelordengobiernos'),
                    'valor',
                  ),
                );
              }
              if (
                igual(prop(v.leer('empleoOtro'), 'ambito_publico_id'), null)
              ) {
                v.escribir('otroAmbitoPub', null);
              } else {
                v.escribir(
                  'otroAmbitoPub',
                  prop(prop(v.leer('empleoOtro'), 'ambitoPublicos'), 'valor'),
                );
              }
              if (
                igual(
                  prop(v.leer('empleoOtro'), 'respuesta_honorarios_id'),
                  null,
                )
              ) {
                v.escribir('contratadoPorHonorariosOtro', null);
              } else {
                if (
                  igual(
                    prop(v.leer('empleoOtro'), 'respuesta_honorarios_id'),
                    1,
                  )
                ) {
                  v.escribir('contratadoPorHonorariosOtro', true);
                } else {
                  v.escribir('contratadoPorHonorariosOtro', false);
                }
              }
              v.escribir(
                'nombreEntePublicoOtro',
                prop(v.leer('empleoOtro'), 'ente_publico'),
              );
              v.escribir(
                'areaAdscripcionOtro',
                prop(v.leer('empleoOtro'), 'area_adscripcion'),
              );
              v.escribir(
                'empleoCargoComisionOtro',
                prop(v.leer('empleoOtro'), 'cargo_comision'),
              );
              v.escribir(
                'contratadoPorHonorariosOtro',
                v.leer('contratadoPorHonorariosOtro'),
              );
              v.escribir(
                'nivelEmpleoCargoComisionOtro',
                prop(v.leer('empleoOtro'), 'fecha_ingreso'),
              );
              v.escribir(
                'funcionPrincipalOtro',
                prop(v.leer('empleoOtro'), 'funcion_pricipal'),
              );
              v.escribir(
                'fechaTomaPosesionOtro',
                prop(v.leer('empleoOtro'), 'fecha_ingreso'),
              );
              v.escribir(
                'telefonoOficinaOtro',
                prop(v.leer('empleoOtro'), 'fecha_ingreso'),
              );
              v.escribir(
                'extensionOtro',
                prop(v.leer('empleoOtro'), 'fecha_ingreso'),
              );
              if (igual(prop(v.leer('empleoOtro'), 'municipio_id'), null)) {
                v.escribir('otroDomEmpClave', null);
                v.escribir('otroDomEmpValor', null);
              } else {
                v.escribir(
                  'otroDomEmpClave',
                  prop(prop(v.leer('empleoOtro'), 'municipios'), 'municipio'),
                );
                v.escribir(
                  'otroDomEmpValor',
                  prop(prop(v.leer('empleoOtro'), 'municipios'), 'clave'),
                );
              }
              if (
                igual(prop(v.leer('empleoOtro'), 'entidad_federativa_id'), null)
              ) {
                v.escribir('otroDomEmpClaveEnt', null);
                v.escribir('otroDomEmpValorEnt', null);
              } else {
                v.escribir(
                  'otroDomEmpClaveEnt',
                  prop(prop(v.leer('empleoOtro'), 'entidades'), 'entidad'),
                );
                v.escribir(
                  'otroDomEmpValorEnt',
                  prop(prop(v.leer('empleoOtro'), 'entidades'), 'clave'),
                );
              }
              v.escribir(
                'otroEmpleoDomicilioMexico',
                PhpArray.de([
                  ['calle', prop(v.leer('empleoOtro'), 'calle')],
                  [
                    'numeroExterior',
                    prop(v.leer('empleoOtro'), 'numero_exterior'),
                  ],
                  [
                    'numeroInterior',
                    prop(v.leer('empleoOtro'), 'numero_interior_piso'),
                  ],
                  [
                    'coloniaLocalidad',
                    prop(v.leer('empleoOtro'), 'colonia_localidad'),
                  ],
                  [
                    'municipioAlcaldia',
                    PhpArray.de([
                      ['clave', v.leer('otroDomEmpClave')],
                      ['valor', v.leer('otroDomEmpValor')],
                    ]),
                  ],
                  [
                    'entidadFederativa',
                    PhpArray.de([
                      ['clave', v.leer('otroDomEmpClaveEnt')],
                      ['valor', v.leer('otroDomEmpValorEnt')],
                    ]),
                  ],
                  ['codigoPostal', prop(v.leer('empleoOtro'), 'codigo_postal')],
                ]),
              );
              v.escribir(
                'otroEmpleoDomicilioExtranjero',
                PhpArray.de([
                  ['calle', null],
                  ['numeroExterior', null],
                  ['numeroInterior', null],
                  ['ciudadLocalidad', null],
                  ['estadoProvincia', null],
                  ['pais', null],
                  ['codigoPostal', null],
                ]),
              );
              v.escribir('otroEmpleoAclaraciones', null);
            }
          } else {
            v.escribir('cuentaConOtroCargoPublico', false);
            v.escribir('otroNivelOrden', null);
            v.escribir('otroAmbitoPub', null);
            v.escribir('nombreEntePublicoOtro', null);
            v.escribir('areaAdscripcionOtro', null);
            v.escribir('empleoCargoComisionOtro', null);
            v.escribir('contratadoPorHonorariosOtro', null);
            v.escribir('nivelEmpleoCargoComisionOtro', null);
            v.escribir('funcionPrincipalOtro', null);
            v.escribir('fechaTomaPosesionOtro', null);
            v.escribir('telefonoOficinaOtro', null);
            v.escribir('extensionOtro', null);
            v.escribir(
              'otroEmpleoDomicilioMexico',
              PhpArray.de([
                ['calle', null],
                ['numeroExterior', null],
                ['numeroInterior', null],
                ['coloniaLocalidad', null],
                [
                  'municipioAlcaldia',
                  PhpArray.de([
                    ['clave', null],
                    ['valor', null],
                  ]),
                ],
                [
                  'entidadFederativa',
                  PhpArray.de([
                    ['clave', null],
                    ['valor', null],
                  ]),
                ],
                ['codigoPostal', null],
              ]),
            );
            v.escribir(
              'otroEmpleoDomicilioExtranjero',
              PhpArray.de([
                ['calle', null],
                ['numeroExterior', null],
                ['numeroInterior', null],
                ['ciudadLocalidad', null],
                ['estadoProvincia', null],
                ['pais', null],
                ['codigoPostal', null],
              ]),
            );
            v.escribir('otroEmpleoAclaraciones', null);
          }
          v.escribir(
            'datos_empleo_declarante',
            PhpArray.de([
              [
                'tipoOperacion',
                prop(
                  prop(
                    prop(v.leer('title'), 'datos_empleo_declarante'),
                    'tipoOperaciones',
                  ),
                  'valor',
                ),
              ],
              ['nivelOrdenGobierno', 'ESTATAL'],
              ['ambitoPublico', 'LEGISLATIVO'],
              ['nombreEntePublico', 'PODER LEGISLATIVO'],
              ['areaAdscripcion', v.leer('adscripcionDeclarante')],
              [
                'empleoCargoComision',
                prop(prop(v.leer('title'), 'servidor_publico'), 'cargo'),
              ],
              ['contratadoPorHonorarios', v.leer('honorariosDeclarante')],
              [
                'nivelEmpleoCargoComision',
                prop(prop(v.leer('title'), 'servidor_publico'), 'nivel_cargo'),
              ],
              [
                'funcionPrincipal',
                prop(
                  prop(v.leer('title'), 'datos_empleo_declarante'),
                  'funcion_principal',
                ),
              ],
              [
                'fechaTomaPosesion',
                prop(prop(v.leer('title'), 'servidor_publico'), 'fecha_inicio'),
              ],
              [
                'telefonoOficina',
                PhpArray.de([
                  [
                    'telefono',
                    prop(
                      prop(v.leer('title'), 'datos_empleo_declarante'),
                      'telefono_oficina',
                    ),
                  ],
                  [
                    'extension',
                    prop(
                      prop(v.leer('title'), 'datos_empleo_declarante'),
                      'extension',
                    ),
                  ],
                ]),
              ],
              [
                'domicilioMexico',
                PhpArray.de([
                  [
                    'calle',
                    prop(
                      prop(v.leer('title'), 'datos_empleo_declarante'),
                      'calle',
                    ),
                  ],
                  [
                    'numeroExterior',
                    prop(
                      prop(v.leer('title'), 'datos_empleo_declarante'),
                      'numero_exterior',
                    ),
                  ],
                  [
                    'numeroInterior',
                    prop(
                      prop(v.leer('title'), 'datos_empleo_declarante'),
                      'numero_interior_piso',
                    ),
                  ],
                  [
                    'coloniaLocalidad',
                    prop(
                      prop(v.leer('title'), 'datos_empleo_declarante'),
                      'colonia_localidad',
                    ),
                  ],
                  [
                    'municipioAlcaldia',
                    PhpArray.de([
                      [
                        'clave',
                        prop(
                          prop(
                            prop(v.leer('title'), 'datos_empleo_declarante'),
                            'municipios',
                          ),
                          'clave',
                        ),
                      ],
                      [
                        'valor',
                        prop(
                          prop(
                            prop(v.leer('title'), 'datos_empleo_declarante'),
                            'municipios',
                          ),
                          'municipio',
                        ),
                      ],
                    ]),
                  ],
                  [
                    'entidadFederativa',
                    PhpArray.de([
                      [
                        'clave',
                        prop(
                          prop(
                            prop(v.leer('title'), 'datos_empleo_declarante'),
                            'entidades',
                          ),
                          'clave',
                        ),
                      ],
                      [
                        'valor',
                        prop(
                          prop(
                            prop(v.leer('title'), 'datos_empleo_declarante'),
                            'entidades',
                          ),
                          'entidad',
                        ),
                      ],
                    ]),
                  ],
                  [
                    'codigoPostal',
                    prop(
                      prop(v.leer('title'), 'datos_empleo_declarante'),
                      'codigo_postal',
                    ),
                  ],
                ]),
              ],
              [
                'domicilioExtranjero',
                PhpArray.de([
                  ['calle', null],
                  ['numeroExterior', null],
                  ['numeroInterior', null],
                  ['ciudadLocalidad', null],
                  ['estadoProvincia', null],
                  ['pais', null],
                  ['codigoPostal', null],
                ]),
              ],
              [
                'aclaracionesObservaciones',
                prop(
                  prop(v.leer('title'), 'datos_empleo_declarante'),
                  'aclaraciones',
                ),
              ],
              [
                'cuentaConOtroCargoPublico',
                v.leer('cuentaConOtroCargoPublico'),
              ],
              [
                'otroEmpleoCargoComision',
                PhpArray.lista([
                  PhpArray.de([
                    ['nivelOrdenGobierno', v.leer('otroNivelOrden')],
                    ['ambitoPublico', v.leer('otroAmbitoPub')],
                    ['nombreEntePublico', v.leer('nombreEntePublicoOtro')],
                    ['areaAdscripcion', v.leer('areaAdscripcionOtro')],
                    ['empleoCargoComision', v.leer('empleoCargoComisionOtro')],
                    [
                      'contratadoPorHonorarios',
                      v.leer('contratadoPorHonorariosOtro'),
                    ],
                    [
                      'nivelEmpleoCargoComision',
                      v.leer('nivelEmpleoCargoComisionOtro'),
                    ],
                    ['funcionPrincipal', v.leer('funcionPrincipalOtro')],
                    ['fechaTomaPosesion', v.leer('fechaTomaPosesionOtro')],
                    [
                      'telefonoOficina',
                      PhpArray.de([
                        ['telefono', v.leer('telefonoOficinaOtro')],
                        ['extension', v.leer('extensionOtro')],
                      ]),
                    ],
                    ['domicilioMexico', v.leer('otroEmpleoDomicilioMexico')],
                    [
                      'domicilioExtranjero',
                      v.leer('otroEmpleoDomicilioExtranjero'),
                    ],
                    [
                      'aclaracionesObservaciones',
                      v.leer('otroEmpleoAclaraciones'),
                    ],
                  ]),
                ]),
              ],
            ]),
          );
        }
      }
    } else {
      if (
        igual(prop(v.leer('title'), 'tipo_movimiento_id'), 1) ||
        igual(prop(v.leer('title'), 'tipo_movimiento_id'), 2) ||
        igual(prop(v.leer('title'), 'tipo_movimiento_id'), 4)
      ) {
        v.escribir('ninguno_datos_empleo_declarante', true);
        v.escribir(
          'datos_empleo_declarante',
          PhpArray.de([
            ['tipoOperacion', null],
            ['nivelOrdenGobierno', null],
            ['ambitoPublico', null],
            ['nombreEntePublico', 'PODER LEGISLATIVO'],
            ['areaAdscripcion', null],
            ['empleoCargoComision', null],
            ['contratadoPorHonorarios', null],
            ['nivelEmpleoCargoComision', null],
            ['funcionPrincipal', null],
            ['fechaTomaPosesion', null],
            [
              'telefonoOficina',
              PhpArray.de([
                ['telefono', null],
                ['extension', null],
              ]),
            ],
            [
              'domicilioMexico',
              PhpArray.de([
                ['calle', null],
                ['numeroExterior', null],
                ['numeroInterior', null],
                ['coloniaLocalidad', null],
                [
                  'municipioAlcaldia',
                  PhpArray.de([
                    ['clave', null],
                    ['valor', null],
                  ]),
                ],
                [
                  'entidadFederativa',
                  PhpArray.de([
                    ['clave', null],
                    ['valor', null],
                  ]),
                ],
                ['codigoPostal', null],
              ]),
            ],
            [
              'domicilioExtranjero',
              PhpArray.de([
                ['calle', null],
                ['numeroExterior', null],
                ['numeroInterior', null],
                ['ciudadLocalidad', null],
                ['estadoProvincia', null],
                ['pais', null],
                ['codigoPostal', null],
              ]),
            ],
            ['aclaracionesObservaciones', null],
          ]),
        );
      } else {
        if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 3)) {
          v.escribir(
            'datos_empleo_declarante',
            PhpArray.de([
              ['tipoOperacion', null],
              ['nivelOrdenGobierno', null],
              ['ambitoPublico', null],
              ['nombreEntePublico', null],
              ['areaAdscripcion', null],
              ['empleoCargoComision', null],
              ['contratadoPorHonorarios', null],
              ['nivelEmpleoCargoComision', null],
              ['funcionPrincipal', null],
              ['fechaTomaPosesion', null],
              [
                'telefonoOficina',
                PhpArray.de([
                  ['telefono', null],
                  ['extension', null],
                ]),
              ],
              [
                'domicilioMexico',
                PhpArray.de([
                  ['calle', null],
                  ['numeroExterior', null],
                  ['numeroInterior', null],
                  ['coloniaLocalidad', null],
                  [
                    'municipioAlcaldia',
                    PhpArray.de([
                      ['clave', null],
                      ['valor', null],
                    ]),
                  ],
                  [
                    'entidadFederativa',
                    PhpArray.de([
                      ['clave', null],
                      ['valor', null],
                    ]),
                  ],
                  ['codigoPostal', null],
                ]),
              ],
              [
                'domicilioExtranjero',
                PhpArray.de([
                  ['calle', null],
                  ['numeroExterior', null],
                  ['numeroInterior', null],
                  ['ciudadLocalidad', null],
                  ['estadoProvincia', null],
                  ['pais', null],
                  ['codigoPostal', null],
                ]),
              ],
              ['aclaracionesObservaciones', null],
              ['cuentaConOtroCargoPublico', null],
              [
                'otroEmpleoCargoComision',
                PhpArray.lista([
                  PhpArray.de([
                    ['nivelOrdenGobierno', null],
                    ['ambitoPublico', null],
                    ['nombreEntePublico', null],
                    ['areaAdscripcion', null],
                    ['empleoCargoComision', null],
                    ['contratadoPorHonorarios', null],
                    ['nivelEmpleoCargoComision', null],
                    ['funcionPrincipal', null],
                    ['fechaTomaPosesion', null],
                    [
                      'telefonoOficina',
                      PhpArray.de([
                        ['telefono', null],
                        ['extension', null],
                      ]),
                    ],
                    [
                      'domicilioMexico',
                      PhpArray.de([
                        ['calle', null],
                        ['numeroExterior', null],
                        ['numeroInterior', null],
                        ['coloniaLocalidad', null],
                        [
                          'municipioAlcaldia',
                          PhpArray.de([
                            ['clave', null],
                            ['valor', null],
                          ]),
                        ],
                        [
                          'entidadFederativa',
                          PhpArray.de([
                            ['clave', null],
                            ['valor', null],
                          ]),
                        ],
                        ['codigoPostal', null],
                      ]),
                    ],
                    [
                      'domicilioExtranjero',
                      PhpArray.de([
                        ['calle', null],
                        ['numeroExterior', null],
                        ['numeroInterior', null],
                        ['ciudadLocalidad', null],
                        ['estadoProvincia', null],
                        ['pais', null],
                        ['codigoPostal', null],
                      ]),
                    ],
                    ['aclaracionesObservaciones', null],
                  ]),
                ]),
              ],
            ]),
          );
        }
      }
    }
    if (igual(prop(v.leer('title'), 'ingresos'), null)) {
      if (
        igual(prop(v.leer('title'), 'tipo_movimiento_id'), 1) ||
        igual(prop(v.leer('title'), 'tipo_movimiento_id'), 2)
      ) {
        v.escribir(
          'ingresos',
          PhpArray.de([
            [
              'remuneracionMensualCargoPublico',
              PhpArray.de([
                ['valor', null],
                ['moneda', null],
              ]),
            ],
            [
              'otrosIngresosMensualesTotal',
              PhpArray.de([
                ['valor', null],
                ['moneda', null],
              ]),
            ],
            [
              'actividadIndustrialComercialEmpresarial',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                [
                  'actividades',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', null],
                          ['moneda', null],
                        ]),
                      ],
                      ['nombreRazonSocial', null],
                      ['tipoNegocio', null],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'actividadFinanciera',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                [
                  'actividades',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', null],
                          ['moneda', null],
                        ]),
                      ],
                      [
                        'tipoInstrumento',
                        PhpArray.de([
                          ['clave', null],
                          ['valor', null],
                        ]),
                      ],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'serviciosProfesionales',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                [
                  'servicios',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', null],
                          ['moneda', null],
                        ]),
                      ],
                      ['tipoServicio', null],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'otrosIngresos',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                [
                  'ingresos',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', null],
                          ['moneda', null],
                        ]),
                      ],
                      ['tipoIngreso', null],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'ingresoMensualNetoDeclarante',
              PhpArray.de([
                ['valor', -1],
                ['moneda', 'MXN'],
              ]),
            ],
            [
              'ingresoMensualNetoParejaDependiente',
              PhpArray.de([
                ['valor', null],
                ['moneda', null],
              ]),
            ],
            [
              'totalIngresosMensualesNetos',
              PhpArray.de([
                ['valor', -1],
                ['moneda', 'MXN'],
              ]),
            ],
            ['aclaracionesObservaciones', null],
          ]),
        );
      } else {
        if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 3)) {
          v.escribir(
            'ingresos',
            PhpArray.de([
              [
                'remuneracionAnualCargoPublico',
                PhpArray.de([
                  ['valor', null],
                  ['moneda', null],
                ]),
              ],
              [
                'otrosIngresosAnualesTotal',
                PhpArray.de([
                  ['valor', null],
                  ['moneda', null],
                ]),
              ],
              [
                'actividadIndustrialComercialEmpresarial',
                PhpArray.de([
                  [
                    'remuneracionTotal',
                    PhpArray.de([
                      ['valor', null],
                      ['moneda', null],
                    ]),
                  ],
                  [
                    'actividades',
                    PhpArray.lista([
                      PhpArray.de([
                        [
                          'remuneracion',
                          PhpArray.de([
                            ['valor', null],
                            ['moneda', null],
                          ]),
                        ],
                        ['nombreRazonSocial', null],
                        ['tipoNegocio', null],
                      ]),
                    ]),
                  ],
                ]),
              ],
              [
                'actividadFinanciera',
                PhpArray.de([
                  [
                    'remuneracionTotal',
                    PhpArray.de([
                      ['valor', null],
                      ['moneda', null],
                    ]),
                  ],
                  [
                    'actividades',
                    PhpArray.lista([
                      PhpArray.de([
                        [
                          'remuneracion',
                          PhpArray.de([
                            ['valor', null],
                            ['moneda', null],
                          ]),
                        ],
                        [
                          'tipoInstrumento',
                          PhpArray.de([
                            ['clave', null],
                            ['valor', null],
                          ]),
                        ],
                      ]),
                    ]),
                  ],
                ]),
              ],
              [
                'serviciosProfesionales',
                PhpArray.de([
                  [
                    'remuneracionTotal',
                    PhpArray.de([
                      ['valor', null],
                      ['moneda', null],
                    ]),
                  ],
                  [
                    'servicios',
                    PhpArray.lista([
                      PhpArray.de([
                        [
                          'remuneracion',
                          PhpArray.de([
                            ['valor', null],
                            ['moneda', null],
                          ]),
                        ],
                        ['tipoServicio', null],
                      ]),
                    ]),
                  ],
                ]),
              ],
              [
                'enajenacionBienes',
                PhpArray.de([
                  [
                    'remuneracionTotal',
                    PhpArray.de([
                      ['valor', null],
                      ['moneda', null],
                    ]),
                  ],
                  [
                    'bienes',
                    PhpArray.lista([
                      PhpArray.de([
                        [
                          'remuneracion',
                          PhpArray.de([
                            ['valor', null],
                            ['moneda', null],
                          ]),
                        ],
                        ['tipoBienEnajenado', null],
                      ]),
                    ]),
                  ],
                ]),
              ],
              [
                'otrosIngresos',
                PhpArray.de([
                  [
                    'remuneracionTotal',
                    PhpArray.de([
                      ['valor', null],
                      ['moneda', null],
                    ]),
                  ],
                  [
                    'ingresos',
                    PhpArray.lista([
                      PhpArray.de([
                        [
                          'remuneracion',
                          PhpArray.de([
                            ['valor', null],
                            ['moneda', null],
                          ]),
                        ],
                        ['tipoIngreso', null],
                      ]),
                    ]),
                  ],
                ]),
              ],
              [
                'ingresoAnualNetoDeclarante',
                PhpArray.de([
                  ['valor', null],
                  ['moneda', null],
                ]),
              ],
              [
                'ingresoAnualNetoParejaDependiente',
                PhpArray.de([
                  ['valor', null],
                  ['moneda', null],
                ]),
              ],
              [
                'totalIngresosAnualesNetos',
                PhpArray.de([
                  ['valor', -1],
                  ['moneda', null],
                ]),
              ],
              ['aclaracionesObservaciones', null],
            ]),
          );
        } else {
          if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 4)) {
            v.escribir(
              'ingresos',
              PhpArray.de([
                [
                  'remuneracionConclusionCargoPublico',
                  PhpArray.de([
                    ['valor', -1],
                    ['moneda', 'MXN'],
                  ]),
                ],
                [
                  'otrosIngresosConclusionTotal',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                [
                  'actividadIndustrialComercialEmpresarial',
                  PhpArray.de([
                    [
                      'remuneracionTotal',
                      PhpArray.de([
                        ['valor', null],
                        ['moneda', null],
                      ]),
                    ],
                    [
                      'actividades',
                      PhpArray.lista([
                        PhpArray.de([
                          [
                            'remuneracion',
                            PhpArray.de([
                              ['valor', null],
                              ['moneda', null],
                            ]),
                          ],
                          ['nombreRazonSocial', null],
                          ['tipoNegocio', null],
                        ]),
                      ]),
                    ],
                  ]),
                ],
                [
                  'actividadFinanciera',
                  PhpArray.de([
                    [
                      'remuneracionTotal',
                      PhpArray.de([
                        ['valor', null],
                        ['moneda', null],
                      ]),
                    ],
                    [
                      'actividades',
                      PhpArray.lista([
                        PhpArray.de([
                          [
                            'remuneracion',
                            PhpArray.de([
                              ['valor', null],
                              ['moneda', null],
                            ]),
                          ],
                          [
                            'tipoInstrumento',
                            PhpArray.de([
                              ['clave', null],
                              ['valor', null],
                            ]),
                          ],
                        ]),
                      ]),
                    ],
                  ]),
                ],
                [
                  'serviciosProfesionales',
                  PhpArray.de([
                    [
                      'remuneracionTotal',
                      PhpArray.de([
                        ['valor', null],
                        ['moneda', null],
                      ]),
                    ],
                    [
                      'servicios',
                      PhpArray.lista([
                        PhpArray.de([
                          [
                            'remuneracion',
                            PhpArray.de([
                              ['valor', null],
                              ['moneda', null],
                            ]),
                          ],
                          ['tipoServicio', null],
                        ]),
                      ]),
                    ],
                  ]),
                ],
                [
                  'enajenacionBienes',
                  PhpArray.de([
                    [
                      'remuneracionTotal',
                      PhpArray.de([
                        ['valor', null],
                        ['moneda', null],
                      ]),
                    ],
                    [
                      'bienes',
                      PhpArray.lista([
                        PhpArray.de([
                          [
                            'remuneracion',
                            PhpArray.de([
                              ['valor', null],
                              ['moneda', null],
                            ]),
                          ],
                          ['tipoBienEnajenado', null],
                        ]),
                      ]),
                    ],
                  ]),
                ],
                [
                  'otrosIngresos',
                  PhpArray.de([
                    [
                      'remuneracionTotal',
                      PhpArray.de([
                        ['valor', null],
                        ['moneda', null],
                      ]),
                    ],
                    [
                      'ingresos',
                      PhpArray.lista([
                        PhpArray.de([
                          [
                            'remuneracion',
                            PhpArray.de([
                              ['valor', null],
                              ['moneda', null],
                            ]),
                          ],
                          ['tipoIngreso', null],
                        ]),
                      ]),
                    ],
                  ]),
                ],
                [
                  'ingresoConclusionNetoDeclarante',
                  PhpArray.de([
                    ['valor', -1],
                    ['moneda', 'MXN'],
                  ]),
                ],
                [
                  'ingresoConclusionNetoParejaDependiente',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                [
                  'totalIngresosConclusionNetos',
                  PhpArray.de([
                    ['valor', -1],
                    ['moneda', 'MXN'],
                  ]),
                ],
                ['aclaracionesObservaciones', null],
              ]),
            );
          }
        }
      }
    } else {
      if (
        igual(
          prop(prop(v.leer('title'), 'ingresos'), 'ingreso_mensual_publico'),
          null,
        ) &&
        distinto(
          prop(prop(v.leer('title'), 'ingresos'), 'ingreso_mensual_publico'),
          0,
        )
      ) {
        v.escribir('remuneracionAnualCargoPublico', -1);
        v.escribir('moneda_remuneracionMensualCargoPublico', 'MXN');
      } else {
        v.escribir(
          'remuneracionAnualCargoPublico',
          intval(
            prop(prop(v.leer('title'), 'ingresos'), 'ingreso_mensual_publico'),
          ),
        );
        v.escribir('moneda_remuneracionMensualCargoPublico', 'MXN');
      }
      if (
        igual(
          prop(prop(v.leer('title'), 'ingresos'), 'ingreso_mensual_suma'),
          null,
        )
      ) {
        v.escribir('moneda_otrosIngresosMensualesTotal', null);
        v.escribir('ingreso_mensual_suma', null);
      } else {
        v.escribir('moneda_otrosIngresosMensualesTotal', 'MXN');
        v.escribir(
          'ingreso_mensual_suma',
          intval(
            prop(prop(v.leer('title'), 'ingresos'), 'ingreso_mensual_suma'),
          ),
        );
      }
      if (
        igual(
          prop(prop(v.leer('title'), 'ingresos'), 'ingreso_por_actividad_ice'),
          null,
        )
      ) {
        v.escribir('moneda_ingreso_por_actividad_ice', null);
        v.escribir('ingreso_por_actividad_ice', null);
      } else {
        v.escribir('moneda_ingreso_por_actividad_ice', 'MXN');
        v.escribir(
          'ingreso_por_actividad_ice',
          intval(
            prop(
              prop(v.leer('title'), 'ingresos'),
              'ingreso_por_actividad_ice',
            ),
          ),
        );
      }
      if (
        igual(
          prop(
            prop(v.leer('title'), 'ingresos'),
            'ingreso_por_actividad_financiera',
          ),
          null,
        )
      ) {
        v.escribir('moneda_ingreso_por_actividad_financiera', null);
        v.escribir('ingreso_por_actividad_financiera', null);
      } else {
        v.escribir('moneda_ingreso_por_actividad_financiera', 'MXN');
        v.escribir(
          'ingreso_por_actividad_financiera',
          intval(
            prop(
              prop(v.leer('title'), 'ingresos'),
              'ingreso_por_actividad_financiera',
            ),
          ),
        );
      }
      if (
        igual(
          prop(
            prop(v.leer('title'), 'ingresos'),
            'ingreso_por_servicios_profesionales',
          ),
          null,
        )
      ) {
        v.escribir('moneda_ingreso_por_servicios_profesionales', null);
        v.escribir('ingreso_por_servicios_profesionales', null);
      } else {
        v.escribir('moneda_ingreso_por_servicios_profesionales', 'MXN');
        v.escribir(
          'ingreso_por_servicios_profesionales',
          intval(
            prop(
              prop(v.leer('title'), 'ingresos'),
              'ingreso_por_servicios_profesionales',
            ),
          ),
        );
      }
      if (
        igual(prop(prop(v.leer('title'), 'ingresos'), 'ingreso_otros'), null)
      ) {
        v.escribir('moneda_ingreso_otros', null);
        v.escribir('ingreso_otros', null);
      } else {
        v.escribir('moneda_ingreso_otros', 'MXN');
        v.escribir(
          'ingreso_otros',
          intval(prop(prop(v.leer('title'), 'ingresos'), 'ingreso_otros')),
        );
      }
      if (
        igual(
          prop(prop(v.leer('title'), 'ingresos'), 'ingreso_mensual_neto'),
          null,
        ) &&
        distinto(
          prop(prop(v.leer('title'), 'ingresos'), 'ingreso_mensual_neto'),
          0,
        )
      ) {
        v.escribir('moneda_ingreso_mensual_neto', -1);
        v.escribir('ingreso_mensual_neto', 'MXN');
      } else {
        v.escribir('moneda_ingreso_mensual_neto', 'MXN');
        v.escribir(
          'ingreso_mensual_neto',
          intval(
            prop(prop(v.leer('title'), 'ingresos'), 'ingreso_mensual_neto'),
          ),
        );
      }
      if (
        igual(
          prop(
            prop(v.leer('title'), 'ingresos'),
            'ingreso_mensual_neto_pareja',
          ),
          null,
        )
      ) {
        v.escribir('moneda_ingreso_mensual_neto_pareja', null);
        v.escribir('ingreso_mensual_neto_pareja', null);
      } else {
        v.escribir('moneda_ingreso_mensual_neto_pareja', 'MXN');
        v.escribir(
          'ingreso_mensual_neto_pareja',
          intval(
            prop(
              prop(v.leer('title'), 'ingresos'),
              'ingreso_mensual_neto_pareja',
            ),
          ),
        );
      }
      if (
        igual(
          prop(
            prop(v.leer('title'), 'ingresos'),
            'total_ingresos_declarante_pareja',
          ),
          null,
        )
      ) {
        v.escribir('moneda_total_ingresos_declarante_pareja', null);
        v.escribir('total_ingresos_declarante_pareja', null);
      } else {
        v.escribir('moneda_total_ingresos_declarante_pareja', 'MXN');
        v.escribir(
          'total_ingresos_declarante_pareja',
          intval(
            prop(
              prop(v.leer('title'), 'ingresos'),
              'total_ingresos_declarante_pareja',
            ),
          ),
        );
      }
      v.escribir('ingresosInstrumentoClave', null);
      v.escribir('ingresosInstrumentoValor', null);
      if (
        igual(prop(v.leer('title'), 'tipo_movimiento_id'), 1) ||
        igual(prop(v.leer('title'), 'tipo_movimiento_id'), 2)
      ) {
        v.escribir(
          'ingresos',
          PhpArray.de([
            [
              'remuneracionMensualCargoPublico',
              PhpArray.de([
                ['valor', v.leer('remuneracionAnualCargoPublico')],
                ['moneda', v.leer('moneda_remuneracionMensualCargoPublico')],
              ]),
            ],
            [
              'otrosIngresosMensualesTotal',
              PhpArray.de([
                ['valor', v.leer('ingreso_mensual_suma')],
                ['moneda', v.leer('moneda_otrosIngresosMensualesTotal')],
              ]),
            ],
            [
              'actividadIndustrialComercialEmpresarial',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', v.leer('ingreso_por_actividad_ice')],
                    ['moneda', v.leer('moneda_ingreso_por_actividad_ice')],
                  ]),
                ],
                [
                  'actividades',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', v.leer('ingreso_por_actividad_ice')],
                          [
                            'moneda',
                            v.leer('moneda_ingreso_por_actividad_ice'),
                          ],
                        ]),
                      ],
                      [
                        'nombreRazonSocial',
                        prop(
                          prop(v.leer('title'), 'ingresos'),
                          'nombre_razon_social',
                        ),
                      ],
                      [
                        'tipoNegocio',
                        prop(
                          prop(v.leer('title'), 'ingresos'),
                          'tipo_de_negocio',
                        ),
                      ],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'actividadFinanciera',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', v.leer('ingreso_por_actividad_financiera')],
                    [
                      'moneda',
                      v.leer('moneda_ingreso_por_actividad_financiera'),
                    ],
                  ]),
                ],
                [
                  'actividades',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', v.leer('ingreso_por_actividad_financiera')],
                          [
                            'moneda',
                            v.leer('moneda_ingreso_por_actividad_financiera'),
                          ],
                        ]),
                      ],
                      [
                        'tipoInstrumento',
                        PhpArray.de([
                          ['clave', v.leer('ingresosInstrumentoClave')],
                          ['valor', v.leer('ingresosInstrumentoValor')],
                        ]),
                      ],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'serviciosProfesionales',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', v.leer('ingreso_por_servicios_profesionales')],
                    [
                      'moneda',
                      v.leer('moneda_ingreso_por_servicios_profesionales'),
                    ],
                  ]),
                ],
                [
                  'servicios',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', null],
                          ['moneda', null],
                        ]),
                      ],
                      ['tipoServicio', null],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'otrosIngresos',
              PhpArray.de([
                [
                  'remuneracionTotal',
                  PhpArray.de([
                    ['valor', v.leer('ingreso_otros')],
                    ['moneda', v.leer('moneda_ingreso_otros')],
                  ]),
                ],
                [
                  'ingresos',
                  PhpArray.lista([
                    PhpArray.de([
                      [
                        'remuneracion',
                        PhpArray.de([
                          ['valor', v.leer('ingreso_otros')],
                          ['moneda', v.leer('moneda_ingreso_otros')],
                        ]),
                      ],
                      [
                        'tipoIngreso',
                        prop(
                          prop(v.leer('title'), 'ingresos'),
                          'tipo_de_ingreso',
                        ),
                      ],
                    ]),
                  ]),
                ],
              ]),
            ],
            [
              'ingresoMensualNetoDeclarante',
              PhpArray.de([
                ['valor', v.leer('ingreso_mensual_neto')],
                ['moneda', v.leer('moneda_ingreso_mensual_neto')],
              ]),
            ],
            [
              'ingresoMensualNetoParejaDependiente',
              PhpArray.de([
                ['valor', null],
                ['moneda', null],
              ]),
            ],
            [
              'totalIngresosMensualesNetos',
              PhpArray.de([
                ['valor', -1],
                ['moneda', 'MXN'],
              ]),
            ],
            ['aclaracionesObservaciones', null],
          ]),
        );
      } else {
        if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 3)) {
          if (
            igual(
              prop(prop(v.leer('title'), 'ingresos'), 'ingreso_enajenacion'),
              null,
            )
          ) {
            v.escribir('monedaEnajenacionIngresos', null);
            v.escribir('ingreso_enajenacion', null);
          } else {
            v.escribir('monedaEnajenacionIngresos', 'MXN');
            v.escribir(
              'ingreso_enajenacion',
              intval(
                prop(prop(v.leer('title'), 'ingresos'), 'ingreso_enajenacion'),
              ),
            );
          }
          if (
            igual(
              prop(prop(v.leer('title'), 'ingresos'), 'tipo_bien_enajenado_id'),
              null,
            )
          ) {
            v.escribir('tipoBienEnajenadoIngreso', null);
          } else {
            v.escribir(
              'tipoBienEnajenadoIngreso',
              prop(
                prop(prop(v.leer('title'), 'ingresos'), 'tipoEnajenaciones'),
                'valor',
              ),
            );
          }
          v.escribir(
            'ingresos',
            PhpArray.de([
              [
                'remuneracionAnualCargoPublico',
                PhpArray.de([
                  ['valor', v.leer('remuneracionAnualCargoPublico')],
                  ['moneda', v.leer('moneda_remuneracionMensualCargoPublico')],
                ]),
              ],
              [
                'otrosIngresosAnualesTotal',
                PhpArray.de([
                  ['valor', v.leer('ingreso_mensual_suma')],
                  ['moneda', v.leer('moneda_otrosIngresosMensualesTotal')],
                ]),
              ],
              [
                'actividadIndustrialComercialEmpresarial',
                PhpArray.de([
                  [
                    'remuneracionTotal',
                    PhpArray.de([
                      ['valor', v.leer('ingreso_por_actividad_ice')],
                      ['moneda', v.leer('moneda_ingreso_por_actividad_ice')],
                    ]),
                  ],
                  [
                    'actividades',
                    PhpArray.lista([
                      PhpArray.de([
                        [
                          'remuneracion',
                          PhpArray.de([
                            ['valor', v.leer('ingreso_por_actividad_ice')],
                            [
                              'moneda',
                              v.leer('moneda_ingreso_por_actividad_ice'),
                            ],
                          ]),
                        ],
                        [
                          'nombreRazonSocial',
                          prop(
                            prop(v.leer('title'), 'ingresos'),
                            'nombre_razon_social',
                          ),
                        ],
                        [
                          'tipoNegocio',
                          prop(
                            prop(v.leer('title'), 'ingresos'),
                            'tipo_de_negocio',
                          ),
                        ],
                      ]),
                    ]),
                  ],
                ]),
              ],
              [
                'actividadFinanciera',
                PhpArray.de([
                  [
                    'remuneracionTotal',
                    PhpArray.de([
                      ['valor', v.leer('ingreso_por_actividad_financiera')],
                      [
                        'moneda',
                        v.leer('moneda_ingreso_por_actividad_financiera'),
                      ],
                    ]),
                  ],
                  [
                    'actividades',
                    PhpArray.lista([
                      PhpArray.de([
                        [
                          'remuneracion',
                          PhpArray.de([
                            [
                              'valor',
                              v.leer('ingreso_por_actividad_financiera'),
                            ],
                            [
                              'moneda',
                              v.leer('moneda_ingreso_por_actividad_financiera'),
                            ],
                          ]),
                        ],
                        [
                          'tipoInstrumento',
                          PhpArray.de([
                            ['clave', v.leer('ingresosInstrumentoClave')],
                            ['valor', v.leer('ingresosInstrumentoValor')],
                          ]),
                        ],
                      ]),
                    ]),
                  ],
                ]),
              ],
              [
                'serviciosProfesionales',
                PhpArray.de([
                  [
                    'remuneracionTotal',
                    PhpArray.de([
                      ['valor', v.leer('ingreso_por_servicios_profesionales')],
                      [
                        'moneda',
                        v.leer('moneda_ingreso_por_servicios_profesionales'),
                      ],
                    ]),
                  ],
                  [
                    'servicios',
                    PhpArray.lista([
                      PhpArray.de([
                        [
                          'remuneracion',
                          PhpArray.de([
                            ['valor', null],
                            ['moneda', null],
                          ]),
                        ],
                        ['tipoServicio', null],
                      ]),
                    ]),
                  ],
                ]),
              ],
              [
                'enajenacionBienes',
                PhpArray.de([
                  [
                    'remuneracionTotal',
                    PhpArray.de([
                      ['valor', v.leer('ingreso_enajenacion')],
                      ['moneda', v.leer('monedaEnajenacionIngresos')],
                    ]),
                  ],
                  [
                    'bienes',
                    PhpArray.lista([
                      PhpArray.de([
                        [
                          'remuneracion',
                          PhpArray.de([
                            ['valor', v.leer('ingreso_enajenacion')],
                            ['moneda', v.leer('monedaEnajenacionIngresos')],
                          ]),
                        ],
                        [
                          'tipoBienEnajenado',
                          v.leer('tipoBienEnajenadoIngreso'),
                        ],
                      ]),
                    ]),
                  ],
                ]),
              ],
              [
                'otrosIngresos',
                PhpArray.de([
                  [
                    'remuneracionTotal',
                    PhpArray.de([
                      ['valor', v.leer('ingreso_otros')],
                      ['moneda', v.leer('moneda_ingreso_otros')],
                    ]),
                  ],
                  [
                    'ingresos',
                    PhpArray.lista([
                      PhpArray.de([
                        [
                          'remuneracion',
                          PhpArray.de([
                            ['valor', v.leer('ingreso_otros')],
                            ['moneda', v.leer('moneda_ingreso_otros')],
                          ]),
                        ],
                        [
                          'tipoIngreso',
                          prop(
                            prop(v.leer('title'), 'ingresos'),
                            'tipo_de_ingreso',
                          ),
                        ],
                      ]),
                    ]),
                  ],
                ]),
              ],
              [
                'ingresoAnualNetoDeclarante',
                PhpArray.de([
                  ['valor', v.leer('ingreso_mensual_neto')],
                  ['moneda', v.leer('moneda_ingreso_mensual_neto')],
                ]),
              ],
              [
                'ingresoAnualNetoParejaDependiente',
                PhpArray.de([
                  ['valor', null],
                  ['moneda', null],
                ]),
              ],
              [
                'totalIngresosAnualesNetos',
                PhpArray.de([
                  ['valor', 0],
                  ['moneda', 'MXN'],
                ]),
              ],
              ['aclaracionesObservaciones', null],
            ]),
          );
        } else {
          if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 4)) {
            if (
              igual(
                prop(prop(v.leer('title'), 'ingresos'), 'ingreso_enajenacion'),
                null,
              )
            ) {
              v.escribir('monedaEnajenacionIngresos', null);
              v.escribir('ingreso_enajenacion', null);
            } else {
              v.escribir('monedaEnajenacionIngresos', 'MXN');
              v.escribir(
                'ingreso_enajenacion',
                intval(
                  prop(
                    prop(v.leer('title'), 'ingresos'),
                    'ingreso_enajenacion',
                  ),
                ),
              );
            }
            if (
              igual(
                prop(
                  prop(v.leer('title'), 'ingresos'),
                  'tipo_bien_enajenado_id',
                ),
                null,
              )
            ) {
              v.escribir('tipoBienEnajenadoIngreso', null);
            } else {
              v.escribir(
                'tipoBienEnajenadoIngreso',
                prop(
                  prop(prop(v.leer('title'), 'ingresos'), 'tipoEnajenaciones'),
                  'valor',
                ),
              );
            }
            v.escribir(
              'ingresos',
              PhpArray.de([
                [
                  'remuneracionConclusionCargoPublico',
                  PhpArray.de([
                    ['valor', v.leer('remuneracionAnualCargoPublico')],
                    [
                      'moneda',
                      v.leer('moneda_remuneracionMensualCargoPublico'),
                    ],
                  ]),
                ],
                [
                  'otrosIngresosConclusionTotal',
                  PhpArray.de([
                    ['valor', v.leer('ingreso_mensual_suma')],
                    ['moneda', v.leer('moneda_otrosIngresosMensualesTotal')],
                  ]),
                ],
                [
                  'actividadIndustrialComercialEmpresarial',
                  PhpArray.de([
                    [
                      'remuneracionTotal',
                      PhpArray.de([
                        ['valor', v.leer('ingreso_por_actividad_ice')],
                        ['moneda', v.leer('moneda_ingreso_por_actividad_ice')],
                      ]),
                    ],
                    [
                      'actividades',
                      PhpArray.lista([
                        PhpArray.de([
                          [
                            'remuneracion',
                            PhpArray.de([
                              ['valor', v.leer('ingreso_por_actividad_ice')],
                              [
                                'moneda',
                                v.leer('moneda_ingreso_por_actividad_ice'),
                              ],
                            ]),
                          ],
                          [
                            'nombreRazonSocial',
                            prop(
                              prop(v.leer('title'), 'ingresos'),
                              'nombre_razon_social',
                            ),
                          ],
                          [
                            'tipoNegocio',
                            prop(
                              prop(v.leer('title'), 'ingresos'),
                              'tipo_de_negocio',
                            ),
                          ],
                        ]),
                      ]),
                    ],
                  ]),
                ],
                [
                  'actividadFinanciera',
                  PhpArray.de([
                    [
                      'remuneracionTotal',
                      PhpArray.de([
                        ['valor', v.leer('ingreso_por_actividad_financiera')],
                        [
                          'moneda',
                          v.leer('moneda_ingreso_por_actividad_financiera'),
                        ],
                      ]),
                    ],
                    [
                      'actividades',
                      PhpArray.lista([
                        PhpArray.de([
                          [
                            'remuneracion',
                            PhpArray.de([
                              [
                                'valor',
                                v.leer('ingreso_por_actividad_financiera'),
                              ],
                              [
                                'moneda',
                                v.leer(
                                  'moneda_ingreso_por_actividad_financiera',
                                ),
                              ],
                            ]),
                          ],
                          [
                            'tipoInstrumento',
                            PhpArray.de([
                              ['clave', v.leer('ingresosInstrumentoClave')],
                              ['valor', v.leer('ingresosInstrumentoValor')],
                            ]),
                          ],
                        ]),
                      ]),
                    ],
                  ]),
                ],
                [
                  'serviciosProfesionales',
                  PhpArray.de([
                    [
                      'remuneracionTotal',
                      PhpArray.de([
                        [
                          'valor',
                          v.leer('ingreso_por_servicios_profesionales'),
                        ],
                        [
                          'moneda',
                          v.leer('moneda_ingreso_por_servicios_profesionales'),
                        ],
                      ]),
                    ],
                    [
                      'servicios',
                      PhpArray.lista([
                        PhpArray.de([
                          [
                            'remuneracion',
                            PhpArray.de([
                              ['valor', null],
                              ['moneda', null],
                            ]),
                          ],
                          ['tipoServicio', null],
                        ]),
                      ]),
                    ],
                  ]),
                ],
                [
                  'enajenacionBienes',
                  PhpArray.de([
                    [
                      'remuneracionTotal',
                      PhpArray.de([
                        ['valor', v.leer('ingreso_enajenacion')],
                        ['moneda', v.leer('monedaEnajenacionIngresos')],
                      ]),
                    ],
                    [
                      'bienes',
                      PhpArray.lista([
                        PhpArray.de([
                          [
                            'remuneracion',
                            PhpArray.de([
                              ['valor', v.leer('ingreso_enajenacion')],
                              ['moneda', v.leer('monedaEnajenacionIngresos')],
                            ]),
                          ],
                          [
                            'tipoBienEnajenado',
                            v.leer('tipoBienEnajenadoIngreso'),
                          ],
                        ]),
                      ]),
                    ],
                  ]),
                ],
                [
                  'otrosIngresos',
                  PhpArray.de([
                    [
                      'remuneracionTotal',
                      PhpArray.de([
                        ['valor', v.leer('ingreso_otros')],
                        ['moneda', v.leer('moneda_ingreso_otros')],
                      ]),
                    ],
                    [
                      'ingresos',
                      PhpArray.lista([
                        PhpArray.de([
                          [
                            'remuneracion',
                            PhpArray.de([
                              ['valor', v.leer('ingreso_otros')],
                              ['moneda', v.leer('moneda_ingreso_otros')],
                            ]),
                          ],
                          [
                            'tipoIngreso',
                            prop(
                              prop(v.leer('title'), 'ingresos'),
                              'tipo_de_ingreso',
                            ),
                          ],
                        ]),
                      ]),
                    ],
                  ]),
                ],
                [
                  'ingresoConclusionNetoDeclarante',
                  PhpArray.de([
                    ['valor', v.leer('ingreso_mensual_neto')],
                    ['moneda', v.leer('moneda_ingreso_mensual_neto')],
                  ]),
                ],
                [
                  'ingresoConclusionNetoParejaDependiente',
                  PhpArray.de([
                    ['valor', null],
                    ['moneda', null],
                  ]),
                ],
                [
                  'totalIngresosConclusionNetos',
                  PhpArray.de([
                    ['valor', -1],
                    ['moneda', 'MXN'],
                  ]),
                ],
                ['aclaracionesObservaciones', null],
              ]),
            );
          }
        }
      }
    }
    v.escribir(
      'situacionPersonalEstadoCivil',
      PhpArray.de([
        ['clave', null],
        ['valor', null],
      ]),
    );
    v.escribir(
      'regimenMatrimonial',
      PhpArray.de([
        ['clave', null],
        ['valor', null],
      ]),
    );
    v.escribir('paisNacimiento', null);
    v.escribir('nacionalidadNacimiento', null);
    v.escribir(
      'domicilio_declaranete',
      PhpArray.de([
        ['calle', null],
        ['numeroExterior', null],
        ['numeroInterior', null],
        ['coloniaLocalidad', null],
        [
          'municipioAlcaldia',
          PhpArray.de([
            ['clave', null],
            ['valor', null],
          ]),
        ],
        [
          'entidadFederativa',
          PhpArray.de([
            ['clave', null],
            ['valor', null],
          ]),
        ],
        ['codigoPostal', null],
      ]),
    );
    v.escribir('aclaraciones_domicilio_declarante', null);
    if (
      igual(prop(v.leer('title'), 'tipo_movimiento_id'), 1) ||
      igual(prop(v.leer('title'), 'tipo_movimiento_id'), 2)
    ) {
      v.escribir('tipoDeclaracion', 'INICIAL');
    } else {
      if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 3)) {
        v.escribir('tipoDeclaracion', 'MODIFICACIÓN');
      } else {
        if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 4)) {
          v.escribir('tipoDeclaracion', 'CONCLUSIÓN');
        }
      }
    }
    v.escribir(
      'fechaDeclaracion',
      carbonFormato(prop(v.leer('title'), 'fecha_envio'), 'Y-m-d\\TH:m:s\\Z'),
    );
    v.escribir(
      'declaraCopleta',
      explode(
        '-',
        prop(prop(v.leer('title'), 'servidor_publico'), 'nivel_cargo'),
      ),
    );
    if (comparar(dim(v.leer('declaraCopleta'), 0), 25) <= 0) {
      v.escribir('completa', false);
    } else {
      v.escribir('completa', true);
    }
    if (comparar(count(prop(v.leer('title'), 'intereses')), 1) >= 0) {
      v.escribir('intereses', true);
    } else {
      v.escribir('intereses', false);
    }
    if (
      igual(prop(v.leer('title'), 'tipo_movimiento_id'), 1) ||
      igual(prop(v.leer('title'), 'tipo_movimiento_id'), 2) ||
      igual(prop(v.leer('title'), 'tipo_movimiento_id'), 4)
    ) {
      v.escribirEn(
        'temparray',
        [v.leer('key')],
        v.escribir(
          'resultados',
          PhpArray.de([
            ['id', strval(prop(v.leer('title'), 'id'))],
            [
              'metadata',
              PhpArray.de([
                ['actualizacion', v.leer('fechaDeclaracion')],
                ['institucion', 'Poder Legislativo'],
                ['contacto', contacto.correo],
                ['personaContacto', contacto.nombre],
                ['tipo', v.leer('tipoDeclaracion')],
                ['declaracionCompleta', v.leer('completa')],
                ['actualizacionConflictoInteres', v.leer('intereses')],
              ]),
            ],
            [
              'declaracion',
              PhpArray.de([
                [
                  'situacionPatrimonial',
                  PhpArray.de([
                    [
                      'datosGenerales',
                      PhpArray.de([
                        [
                          'nombre',
                          prop(
                            prop(v.leer('title'), 'servidor_publico'),
                            'nombre',
                          ),
                        ],
                        [
                          'primerApellido',
                          prop(
                            prop(v.leer('title'), 'servidor_publico'),
                            'primer_apellido',
                          ),
                        ],
                        [
                          'segundoApellido',
                          prop(
                            prop(v.leer('title'), 'servidor_publico'),
                            'segundo_apellido',
                          ),
                        ],
                        ['curp', null],
                        [
                          'rfc',
                          PhpArray.de([
                            ['rfc', null],
                            ['homoClave', null],
                          ]),
                        ],
                        [
                          'correoElectronico',
                          PhpArray.de([
                            [
                              'institucional',
                              prop(v.leer('title'), 'correo_institucional'),
                            ],
                            ['personal', null],
                          ]),
                        ],
                        [
                          'telefono',
                          PhpArray.de([
                            ['casa', null],
                            ['celularPersonal', null],
                          ]),
                        ],
                        [
                          'situacionPersonalEstadoCivil',
                          v.leer('situacionPersonalEstadoCivil'),
                        ],
                        ['regimenMatrimonial', v.leer('regimenMatrimonial')],
                        ['paisNacimiento', v.leer('paisNacimiento')],
                        ['nacionalidad', v.leer('paisNacimiento')],
                        ['aclaracionesObservaciones', null],
                      ]),
                    ],
                    [
                      'domicilioDeclarante',
                      PhpArray.de([
                        ['domicilioMexico', v.leer('domicilio_declaranete')],
                        [
                          'domicilioExtranjero',
                          PhpArray.de([
                            ['calle', null],
                            ['numeroExterior', null],
                            ['numeroInterior', null],
                            ['ciudadLocalidad', null],
                            ['estadoProvincia', null],
                            ['pais', null],
                            ['codigoPostal', null],
                          ]),
                        ],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_domicilio_declarante'),
                        ],
                      ]),
                    ],
                    [
                      'datosCurricularesDeclarante',
                      v.leer('datosCurricularesDeclarante'),
                    ],
                    [
                      'datosEmpleoCargoComision',
                      v.leer('datos_empleo_declarante'),
                    ],
                    [
                      'experienciaLaboral',
                      PhpArray.de([
                        ['ninguno', v.leer('ninguno_experiencia')],
                        ['experiencia', v.leer('experiencia')],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_experiencia'),
                        ],
                      ]),
                    ],
                    ['datosPareja', v.leer('pareja')],
                    [
                      'datosDependienteEconomico',
                      PhpArray.de([
                        ['ninguno', v.leer('ninguno_dependientes')],
                        ['dependienteEconomico', v.leer('dependientesE')],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_dependientes_economicos'),
                        ],
                      ]),
                    ],
                    ['ingresos', v.leer('ingresos')],
                    [
                      'actividadAnualAnterior',
                      v.leer('servidor_anio_anterior'),
                    ],
                    [
                      'bienesInmuebles',
                      PhpArray.de([
                        ['ninguno', v.leer('ninguno_bienesInmuebles')],
                        ['bienInmueble', v.leer('bienesInmueblres')],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_bienesImuebles'),
                        ],
                      ]),
                    ],
                    [
                      'vehiculos',
                      PhpArray.de([
                        ['ninguno', v.leer('ninguno')],
                        ['vehiculo', v.leer('vehiculos_d')],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_vehiculos'),
                        ],
                      ]),
                    ],
                    [
                      'bienesMuebles',
                      PhpArray.de([
                        ['ninguno', v.leer('ninguno_muebles')],
                        ['bienMueble', v.leer('muebles')],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_muebles'),
                        ],
                      ]),
                    ],
                    [
                      'inversiones',
                      PhpArray.de([
                        ['ninguno', v.leer('ninguno_inversiones')],
                        ['inversion', v.leer('inversiones')],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_inversiones'),
                        ],
                      ]),
                    ],
                    [
                      'adeudos',
                      PhpArray.de([
                        ['ninguno', v.leer('ninguno_adeudos')],
                        ['adeudo', v.leer('adeudos')],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_adeudos'),
                        ],
                      ]),
                    ],
                    [
                      'prestamoOComodato',
                      PhpArray.de([
                        ['ninguno', v.leer('ninguno_prestamo')],
                        [
                          'prestamo',
                          PhpArray.lista([
                            PhpArray.de([
                              [
                                'tipoOperacion',
                                v.leer('tipoOperacionPrestamo'),
                              ],
                              [
                                'tipoBien',
                                PhpArray.de([
                                  [
                                    'inmueble',
                                    v.leer('prestamoComoDato_inmueble'),
                                  ],
                                  [
                                    'vehiculo',
                                    v.leer('prestamoComoDato_vehiculo'),
                                  ],
                                ]),
                              ],
                              [
                                'duenoTitular',
                                PhpArray.de([
                                  ['tipoDuenoTitular', null],
                                  ['nombreTitular', null],
                                  ['rfc', null],
                                  ['relacionConTitular', null],
                                ]),
                              ],
                            ]),
                          ]),
                        ],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_prestamos'),
                        ],
                      ]),
                    ],
                  ]),
                ],
                [
                  'interes',
                  PhpArray.de([
                    [
                      'participacion',
                      PhpArray.de([
                        ['ninguno', v.leer('ninguno_participacion_empresas')],
                        ['participacion', v.leer('participacion_empresas')],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_participacion_empresas'),
                        ],
                      ]),
                    ],
                    [
                      'participacionTomaDecisiones',
                      PhpArray.de([
                        ['ninguno', v.leer('ninguno_TomaDecisiones')],
                        ['participacion', v.leer('TomaDecisiones')],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_tomaDecisiones'),
                        ],
                      ]),
                    ],
                    [
                      'apoyos',
                      PhpArray.de([
                        ['ninguno', v.leer('ninguno_apoyo')],
                        ['apoyo', v.leer('apoyos')],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_apoyo'),
                        ],
                      ]),
                    ],
                    [
                      'representacion',
                      PhpArray.de([
                        ['ninguno', v.leer('ninguno_representacion')],
                        ['representacion', v.leer('representacion')],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_presentacion'),
                        ],
                      ]),
                    ],
                    [
                      'clientesPrincipales',
                      PhpArray.de([
                        ['ninguno', v.leer('ninguno_clientesPrincipales')],
                        ['cliente', v.leer('clientesPrincipales')],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_clientes'),
                        ],
                      ]),
                    ],
                    [
                      'beneficiosPrivados',
                      PhpArray.de([
                        ['ninguno', v.leer('ninguno_beneficiosPrivados')],
                        ['beneficio', v.leer('beneficiosPrivados')],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_beneficios'),
                        ],
                      ]),
                    ],
                    [
                      'fideicomisos',
                      PhpArray.de([
                        ['ninguno', v.leer('ninguno_fideicomisos')],
                        ['fideicomiso', v.leer('fideicomisos')],
                        [
                          'aclaracionesObservaciones',
                          v.leer('aclaraciones_fideicomisos'),
                        ],
                      ]),
                    ],
                  ]),
                ],
              ]),
            ],
          ]),
        ),
      );
    } else {
      if (igual(prop(v.leer('title'), 'tipo_movimiento_id'), 3)) {
        v.escribirEn(
          'temparrayMod',
          [v.leer('key')],
          v.escribir(
            'resultados',
            PhpArray.de([
              ['id', strval(prop(v.leer('title'), 'id'))],
              [
                'metadata',
                PhpArray.de([
                  ['actualizacion', v.leer('fechaDeclaracion')],
                  ['institucion', 'Poder Legislativo'],
                  ['contacto', contacto.correo],
                  ['personaContacto', contacto.nombre],
                  ['tipo', v.leer('tipoDeclaracion')],
                  ['declaracionCompleta', v.leer('completa')],
                  ['actualizacionConflictoInteres', v.leer('intereses')],
                ]),
              ],
              [
                'declaracion',
                PhpArray.de([
                  [
                    'situacionPatrimonial',
                    PhpArray.de([
                      [
                        'datosGenerales',
                        PhpArray.de([
                          [
                            'nombre',
                            prop(
                              prop(v.leer('title'), 'servidor_publico'),
                              'nombre',
                            ),
                          ],
                          [
                            'primerApellido',
                            prop(
                              prop(v.leer('title'), 'servidor_publico'),
                              'primer_apellido',
                            ),
                          ],
                          [
                            'segundoApellido',
                            prop(
                              prop(v.leer('title'), 'servidor_publico'),
                              'segundo_apellido',
                            ),
                          ],
                          ['curp', null],
                          [
                            'rfc',
                            PhpArray.de([
                              ['rfc', null],
                              ['homoClave', null],
                            ]),
                          ],
                          [
                            'correoElectronico',
                            PhpArray.de([
                              [
                                'institucional',
                                prop(v.leer('title'), 'correo_institucional'),
                              ],
                              ['personal', null],
                            ]),
                          ],
                          [
                            'telefono',
                            PhpArray.de([
                              ['casa', null],
                              ['celularPersonal', null],
                            ]),
                          ],
                          [
                            'situacionPersonalEstadoCivil',
                            v.leer('situacionPersonalEstadoCivil'),
                          ],
                          ['regimenMatrimonial', v.leer('regimenMatrimonial')],
                          ['paisNacimiento', v.leer('paisNacimiento')],
                          ['nacionalidad', v.leer('paisNacimiento')],
                          ['aclaracionesObservaciones', null],
                        ]),
                      ],
                      [
                        'domicilioDeclarante',
                        PhpArray.de([
                          ['domicilioMexico', v.leer('domicilio_declaranete')],
                          [
                            'domicilioExtranjero',
                            PhpArray.de([
                              ['calle', null],
                              ['numeroExterior', null],
                              ['numeroInterior', null],
                              ['ciudadLocalidad', null],
                              ['estadoProvincia', null],
                              ['pais', null],
                              ['codigoPostal', null],
                            ]),
                          ],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_domicilio_declarante'),
                          ],
                        ]),
                      ],
                      [
                        'datosCurricularesDeclarante',
                        v.leer('datosCurricularesDeclarante'),
                      ],
                      [
                        'datosEmpleoCargoComision',
                        v.leer('datos_empleo_declarante'),
                      ],
                      [
                        'experienciaLaboral',
                        PhpArray.de([
                          ['ninguno', v.leer('ninguno_experiencia')],
                          ['experiencia', v.leer('experiencia')],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_experiencia'),
                          ],
                        ]),
                      ],
                      ['datosPareja', v.leer('pareja')],
                      [
                        'datosDependienteEconomico',
                        PhpArray.de([
                          ['ninguno', v.leer('ninguno_dependientes')],
                          ['dependienteEconomico', v.leer('dependientesE')],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_dependientes_economicos'),
                          ],
                        ]),
                      ],
                      ['ingresos', v.leer('ingresos')],
                      [
                        'bienesInmuebles',
                        PhpArray.de([
                          ['ninguno', v.leer('ninguno_bienesInmuebles')],
                          ['bienInmueble', v.leer('bienesInmueblres')],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_bienesImuebles'),
                          ],
                        ]),
                      ],
                      [
                        'vehiculos',
                        PhpArray.de([
                          ['ninguno', v.leer('ninguno')],
                          ['vehiculo', v.leer('vehiculos_d')],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_vehiculos'),
                          ],
                        ]),
                      ],
                      [
                        'bienesMuebles',
                        PhpArray.de([
                          ['ninguno', v.leer('ninguno_muebles')],
                          ['bienMueble', v.leer('muebles')],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_muebles'),
                          ],
                        ]),
                      ],
                      [
                        'inversiones',
                        PhpArray.de([
                          ['ninguno', v.leer('ninguno_inversiones')],
                          ['inversion', v.leer('inversiones')],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_inversiones'),
                          ],
                        ]),
                      ],
                      [
                        'adeudos',
                        PhpArray.de([
                          ['ninguno', v.leer('ninguno_adeudos')],
                          ['adeudo', v.leer('adeudos')],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_adeudos'),
                          ],
                        ]),
                      ],
                      [
                        'prestamoOComodato',
                        PhpArray.de([
                          ['ninguno', v.leer('ninguno_prestamo')],
                          [
                            'prestamo',
                            PhpArray.lista([
                              PhpArray.de([
                                [
                                  'tipoOperacion',
                                  v.leer('tipoOperacionPrestamo'),
                                ],
                                [
                                  'tipoBien',
                                  PhpArray.de([
                                    [
                                      'inmueble',
                                      v.leer('prestamoComoDato_inmueble'),
                                    ],
                                    [
                                      'vehiculo',
                                      v.leer('prestamoComoDato_vehiculo'),
                                    ],
                                  ]),
                                ],
                                [
                                  'duenoTitular',
                                  PhpArray.de([
                                    ['tipoDuenoTitular', null],
                                    ['nombreTitular', null],
                                    ['rfc', null],
                                    ['relacionConTitular', null],
                                  ]),
                                ],
                              ]),
                            ]),
                          ],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_prestamos'),
                          ],
                        ]),
                      ],
                    ]),
                  ],
                  [
                    'interes',
                    PhpArray.de([
                      [
                        'participacion',
                        PhpArray.de([
                          ['ninguno', v.leer('ninguno_participacion_empresas')],
                          ['participacion', v.leer('participacion_empresas')],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_participacion_empresas'),
                          ],
                        ]),
                      ],
                      [
                        'participacionTomaDecisiones',
                        PhpArray.de([
                          ['ninguno', v.leer('ninguno_TomaDecisiones')],
                          ['participacion', v.leer('TomaDecisiones')],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_tomaDecisiones'),
                          ],
                        ]),
                      ],
                      [
                        'apoyos',
                        PhpArray.de([
                          ['ninguno', v.leer('ninguno_apoyo')],
                          ['apoyo', v.leer('apoyos')],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_apoyo'),
                          ],
                        ]),
                      ],
                      [
                        'representacion',
                        PhpArray.de([
                          ['ninguno', v.leer('ninguno_representacion')],
                          ['representacion', v.leer('representacion')],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_presentacion'),
                          ],
                        ]),
                      ],
                      [
                        'clientesPrincipales',
                        PhpArray.de([
                          ['ninguno', v.leer('ninguno_clientesPrincipales')],
                          ['cliente', v.leer('clientesPrincipales')],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_clientes'),
                          ],
                        ]),
                      ],
                      [
                        'beneficiosPrivados',
                        PhpArray.de([
                          ['ninguno', v.leer('ninguno_beneficiosPrivados')],
                          ['beneficio', v.leer('beneficiosPrivados')],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_beneficios'),
                          ],
                        ]),
                      ],
                      [
                        'fideicomisos',
                        PhpArray.de([
                          ['ninguno', v.leer('ninguno_fideicomisos')],
                          ['fideicomiso', v.leer('fideicomisos')],
                          [
                            'aclaracionesObservaciones',
                            v.leer('aclaraciones_fideicomisos'),
                          ],
                        ]),
                      ],
                    ]),
                  ],
                ]),
              ],
            ]),
          ),
        );
      }
    }
  }
}
