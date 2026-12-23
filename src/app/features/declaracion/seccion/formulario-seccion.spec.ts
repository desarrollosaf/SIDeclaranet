import { DATOS_GENERALES } from '../secciones/datos-generales';
import { CampoSeccion, ConfigSeccion } from '../secciones';
import { todosLosCampos } from '../secciones/tipos';
import { DOMICILIO } from '../secciones/domicilio';
import {
  camposOcultos,
  crearGrupo,
  sincronizarVisibilidad,
  valoresParaEnviar,
} from './formulario-seccion';

describe('formulario de sección', () => {
  it('aplica los validadores de la configuración', () => {
    const grupo = crearGrupo(todosLosCampos(DATOS_GENERALES));
    const c = grupo.controls;
    expect(c['correoPersonal'].hasError('required')).toBe(true);
    c['correoPersonal'].setValue('no-correo');
    expect(c['correoPersonal'].hasError('email')).toBe(true);
    c['telefonoPersonal'].setValue('123');
    expect(c['telefonoPersonal'].hasError('pattern')).toBe(true);
    c['telefonoPersonal'].setValue('7225555555');
    expect(c['telefonoPersonal'].valid).toBe(true);
    c['observaciones'].setValue('x'.repeat(256));
    expect(c['observaciones'].hasError('maxlength')).toBe(true);
  });

  it('no crea controles para los campos fijos', () => {
    const grupo = crearGrupo(todosLosCampos(DATOS_GENERALES));
    expect(grupo.contains('curp')).toBe(false);
  });

  it('visibleSi oculta, deshabilita y limpia en cascada', () => {
    const grupo = crearGrupo(todosLosCampos(DATOS_GENERALES));
    grupo.patchValue({ situacionPersonalId: 2, regimenMatrimonialId: 3, regimenEspecificar: 'X' });
    let ocultos = sincronizarVisibilidad(grupo, todosLosCampos(DATOS_GENERALES), 2, false);
    expect(ocultos.has('regimenMatrimonialId')).toBe(false);
    expect(ocultos.has('regimenEspecificar')).toBe(false);

    grupo.patchValue({ situacionPersonalId: 1 });
    ocultos = sincronizarVisibilidad(grupo, todosLosCampos(DATOS_GENERALES), 2, false);
    expect(ocultos.has('regimenMatrimonialId')).toBe(true);
    expect(ocultos.has('regimenEspecificar')).toBe(true);
    expect(grupo.controls['regimenMatrimonialId'].value).toBeNull();
    expect(grupo.controls['regimenEspecificar'].value).toBeNull();
    expect(grupo.controls['regimenEspecificar'].disabled).toBe(true);

    // Como el viejo: concubinato (5) no pide régimen; casado (2) sí.
    grupo.patchValue({ situacionPersonalId: 5 });
    sincronizarVisibilidad(grupo, todosLosCampos(DATOS_GENERALES), 2, false);
    expect(grupo.controls['regimenMatrimonialId'].enabled).toBe(false);

    grupo.patchValue({ situacionPersonalId: 2 });
    sincronizarVisibilidad(grupo, todosLosCampos(DATOS_GENERALES), 2, false);
    expect(grupo.controls['regimenMatrimonialId'].enabled).toBe(true);
  });

  it('oculta la pregunta del año anterior en la declaración inicial', () => {
    expect(camposOcultos(todosLosCampos(DATOS_GENERALES), {}, 1).has('respuestaId')).toBe(true);
    expect(camposOcultos(todosLosCampos(DATOS_GENERALES), {}, 2).has('respuestaId')).toBe(false);
  });

  it('envía null en vacíos y ocultos y recorta el texto', () => {
    const grupo = crearGrupo(todosLosCampos(DOMICILIO));
    grupo.patchValue({ calle: '  AV. REFORMA ', numInt: '' });
    const valores = valoresParaEnviar(grupo, todosLosCampos(DOMICILIO), new Set(['colonia']));
    expect(valores['calle']).toBe('AV. REFORMA');
    expect(valores['numInt']).toBeNull();
    expect(valores['colonia']).toBeNull();
  });

  it('valida el código postal de 5 dígitos', () => {
    const grupo = crearGrupo(todosLosCampos(DOMICILIO));
    grupo.controls['codigoPostal'].setValue('123');
    expect(grupo.controls['codigoPostal'].hasError('pattern')).toBe(true);
    grupo.controls['codigoPostal'].setValue('50000');
    expect(grupo.controls['codigoPostal'].valid).toBe(true);
  });

  describe('campos compuestos', () => {
    const campos: CampoSeccion[] = [
      { nombre: 'tipo', etiqueta: 'Tipo', tipo: 'radio', requerido: true },
      { nombre: 'pais', etiqueta: 'País', tipo: 'select' },
      {
        nombre: 'rfc',
        etiqueta: 'RFC',
        tipo: 'texto',
        visibleSi: [
          { campo: 'tipo', valores: [1] },
          { campo: 'pais', valores: [10] },
        ],
      },
      { nombre: 'solo3', etiqueta: 'Solo modificación', tipo: 'texto', soloEnTipos: [3] },
      { nombre: 'precio', etiqueta: 'Precio', tipo: 'moneda' },
      { nombre: 'cantidad', etiqueta: 'Cantidad', tipo: 'moneda' },
      {
        nombre: 'total',
        etiqueta: 'Total',
        tipo: 'calculado',
        formula: (v) => Number(v['precio']) * Number(v['cantidad']),
      },
      { nombre: 'titulo', etiqueta: 'Título', tipo: 'seccionTitulo' },
    ];

    it('visibleSi con varias condiciones exige que se cumplan todas', () => {
      expect(camposOcultos(campos, { tipo: 1, pais: 10 }, 1).has('rfc')).toBe(false);
      expect(camposOcultos(campos, { tipo: 1, pais: 11 }, 1).has('rfc')).toBe(true);
      expect(camposOcultos(campos, { tipo: 2, pais: 10 }, 1).has('rfc')).toBe(true);
    });

    it('soloEnTipos oculta el campo en los demás tipos de movimiento', () => {
      expect(camposOcultos(campos, {}, 1).has('solo3')).toBe(true);
      expect(camposOcultos(campos, {}, 3).has('solo3')).toBe(false);
    });

    it('seccionTitulo no crea control y el calculado va deshabilitado', () => {
      const grupo = crearGrupo(campos);
      expect(grupo.contains('titulo')).toBe(false);
      expect(grupo.controls['total'].disabled).toBe(true);
    });

    it('recalcula el campo calculado al sincronizar y no lo envía', () => {
      const grupo = crearGrupo(campos);
      grupo.patchValue({ precio: '10.50', cantidad: '3' });
      const ocultos = sincronizarVisibilidad(grupo, campos, 1, false);
      expect(grupo.controls['total'].value).toBe('31.50');
      const valores = valoresParaEnviar(grupo, campos, ocultos);
      expect('total' in valores).toBe(false);
      expect(valores['precio']).toBe(10.5);
      expect(valores['cantidad']).toBe(3);
    });

    it('moneda rechaza negativos, texto y más de 2 decimales', () => {
      const grupo = crearGrupo(campos);
      const c = grupo.controls['precio'];
      for (const malo of ['-1', 'abc', '1.234']) {
        c.setValue(malo);
        expect(c.hasError('moneda')).toBe(true);
      }
      for (const bueno of ['0', '1200', '1200.5', '1200.55', '1,200.55', '']) {
        c.setValue(bueno);
        expect(c.valid).toBe(true);
      }
    });

    it('los campos de un grupo respetan la visibilidad del grupo', () => {
      const compuesta = todosLosCampos({
        clave: 'x',
        titulo: 'X',
        ayuda: [],
        campos: [{ nombre: 'tipo', etiqueta: 'Tipo', tipo: 'radio' }],
        grupos: [
          {
            titulo: 'Persona moral',
            visibleSi: { campo: 'tipo', valores: [2] },
            campos: [{ nombre: 'razon', etiqueta: 'Razón social', tipo: 'texto' }],
          },
        ],
      });
      expect(camposOcultos(compuesta, { tipo: 1 }, 1).has('razon')).toBe(true);
      expect(camposOcultos(compuesta, { tipo: 2 }, 1).has('razon')).toBe(false);
    });
  });
  describe('condiciones distintoDe y noVacio', () => {
    const campos: CampoSeccion[] = [
      { nombre: 'forma', etiqueta: 'Forma', tipo: 'select' },
      { nombre: 'monto', etiqueta: 'Monto', tipo: 'moneda' },
      {
        nombre: 'pago',
        etiqueta: 'Pago',
        tipo: 'select',
        visibleSi: { campo: 'forma', distintoDe: [3, 4, 5] },
      },
      {
        nombre: 'detalle',
        etiqueta: 'Detalle',
        tipo: 'texto',
        visibleSi: { campo: 'monto', noVacio: true },
      },
      {
        nombre: 'ambos',
        etiqueta: 'Ambos',
        tipo: 'texto',
        visibleSi: { campo: 'forma', noVacio: true, distintoDe: [1] },
      },
      {
        nombre: 'lista',
        etiqueta: 'Lista',
        tipo: 'texto',
        visibleSi: [
          { campo: 'monto', noVacio: true },
          { campo: 'forma', distintoDe: [2] },
        ],
      },
    ];

    it('distintoDe muestra el campo salvo con los valores listados (vacío cuenta como distinto)', () => {
      expect(camposOcultos(campos, { forma: 3 }, null).has('pago')).toBe(true);
      expect(camposOcultos(campos, { forma: '5' }, null).has('pago')).toBe(true);
      expect(camposOcultos(campos, { forma: 1 }, null).has('pago')).toBe(false);
      expect(camposOcultos(campos, { forma: null }, null).has('pago')).toBe(false);
    });

    it('noVacio exige un valor (el 0 cuenta como valor; espacios no)', () => {
      expect(camposOcultos(campos, {}, null).has('detalle')).toBe(true);
      expect(camposOcultos(campos, { monto: '' }, null).has('detalle')).toBe(true);
      expect(camposOcultos(campos, { monto: '   ' }, null).has('detalle')).toBe(true);
      expect(camposOcultos(campos, { monto: 0 }, null).has('detalle')).toBe(false);
      expect(camposOcultos(campos, { monto: '10.50' }, null).has('detalle')).toBe(false);
    });

    it('noVacio y distintoDe juntos en una condición deben cumplirse los dos', () => {
      expect(camposOcultos(campos, {}, null).has('ambos')).toBe(true);
      expect(camposOcultos(campos, { forma: 1 }, null).has('ambos')).toBe(true);
      expect(camposOcultos(campos, { forma: 2 }, null).has('ambos')).toBe(false);
    });

    it('combinadas en una lista de condiciones deben cumplirse todas', () => {
      expect(camposOcultos(campos, { monto: 5, forma: 2 }, null).has('lista')).toBe(true);
      expect(camposOcultos(campos, { monto: 5, forma: 1 }, null).has('lista')).toBe(false);
      expect(camposOcultos(campos, { forma: 1 }, null).has('lista')).toBe(true);
    });

    it('limpia y deshabilita el campo cuando deja de cumplirse', () => {
      const grupo = crearGrupo(campos);
      grupo.patchValue({ monto: '100', detalle: 'X' });
      sincronizarVisibilidad(grupo, campos, null, false);
      expect(grupo.controls['detalle'].enabled).toBe(true);
      grupo.patchValue({ monto: '' });
      sincronizarVisibilidad(grupo, campos, null, false);
      expect(grupo.controls['detalle'].disabled).toBe(true);
      expect(grupo.controls['detalle'].value).toBeNull();
    });

    it('en un grupo, su condición se suma a la del campo (distintoDe + noVacio)', () => {
      const config: ConfigSeccion = {
        clave: 'x',
        titulo: 'X',
        ayuda: [],
        campos: [
          { nombre: 'tipo', etiqueta: 'Tipo', tipo: 'select' },
          { nombre: 'monto', etiqueta: 'Monto', tipo: 'moneda' },
        ],
        grupos: [
          {
            visibleSi: { campo: 'tipo', distintoDe: [8] },
            campos: [
              {
                nombre: 'extra',
                etiqueta: 'Extra',
                tipo: 'texto',
                visibleSi: { campo: 'monto', noVacio: true },
              },
            ],
          },
        ],
      };
      const todos = todosLosCampos(config);
      expect(camposOcultos(todos, { tipo: 8, monto: 1 }, null).has('extra')).toBe(true);
      expect(camposOcultos(todos, { tipo: 1, monto: '' }, null).has('extra')).toBe(true);
      expect(camposOcultos(todos, { tipo: 1, monto: 1 }, null).has('extra')).toBe(false);
    });
  });
});
