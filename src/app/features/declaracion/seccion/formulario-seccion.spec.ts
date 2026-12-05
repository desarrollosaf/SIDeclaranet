import { DATOS_GENERALES } from '../secciones/datos-generales';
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
});
