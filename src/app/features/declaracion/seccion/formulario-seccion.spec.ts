import { DATOS_GENERALES } from '../secciones/datos-generales';
import { CampoSeccion } from '../secciones';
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
    const grupo = crearGrupo(DATOS_GENERALES.campos);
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
    const grupo = crearGrupo(DATOS_GENERALES.campos);
    expect(grupo.contains('curp')).toBe(false);
  });

  it('visibleSi oculta, deshabilita y limpia en cascada', () => {
    const grupo = crearGrupo(DATOS_GENERALES.campos);
    grupo.patchValue({ situacionPersonalId: 2, regimenMatrimonialId: 3, regimenEspecificar: 'X' });
    let ocultos = sincronizarVisibilidad(grupo, DATOS_GENERALES.campos, 2, false);
    expect(ocultos.has('regimenMatrimonialId')).toBe(false);
    expect(ocultos.has('regimenEspecificar')).toBe(false);

    grupo.patchValue({ situacionPersonalId: 1 });
    ocultos = sincronizarVisibilidad(grupo, DATOS_GENERALES.campos, 2, false);
    expect(ocultos.has('regimenMatrimonialId')).toBe(true);
    expect(ocultos.has('regimenEspecificar')).toBe(true);
    expect(grupo.controls['regimenMatrimonialId'].value).toBeNull();
    expect(grupo.controls['regimenEspecificar'].value).toBeNull();
    expect(grupo.controls['regimenEspecificar'].disabled).toBe(true);

    grupo.patchValue({ situacionPersonalId: 5 });
    sincronizarVisibilidad(grupo, DATOS_GENERALES.campos, 2, false);
    expect(grupo.controls['regimenMatrimonialId'].enabled).toBe(true);
  });

  it('oculta la pregunta del año anterior en la declaración inicial', () => {
    expect(camposOcultos(DATOS_GENERALES.campos, {}, 1).has('respuestaId')).toBe(true);
    expect(camposOcultos(DATOS_GENERALES.campos, {}, 2).has('respuestaId')).toBe(false);
  });

  it('envía null en vacíos y ocultos y recorta el texto', () => {
    const grupo = crearGrupo(DOMICILIO.campos);
    grupo.patchValue({ calle: '  AV. REFORMA ', numInt: '' });
    const valores = valoresParaEnviar(grupo, DOMICILIO.campos, new Set(['colonia']));
    expect(valores['calle']).toBe('AV. REFORMA');
    expect(valores['numInt']).toBeNull();
    expect(valores['colonia']).toBeNull();
  });

  it('valida el código postal de 5 dígitos', () => {
    const grupo = crearGrupo(DOMICILIO.campos);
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
      expect(grupo.controls['total'].value).toBe(31.5);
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
      for (const bueno of ['0', '1200', '1200.5', '1200.55', '']) {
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
});
