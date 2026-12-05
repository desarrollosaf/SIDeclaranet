import { PlantillasService } from './plantillas.service';

describe('PlantillasService', () => {
  let servicio: PlantillasService;

  beforeEach(() => {
    servicio = new PlantillasService();
  });

  it('rechaza nombres de plantilla con rutas', () => {
    expect(() => servicio.cargar('../app')).toThrow();
    expect(() => servicio.cargar('declaracion/../index.blade')).toThrow();
    expect(() => servicio.cargar('a/b/c')).toThrow();
  });

  it('carga plantillas de una subcarpeta', () => {
    expect(servicio.cargar('declaracion/index.blade')).toContain(
      'DATOS GENERALES DEL DECLARANTE',
    );
  });

  it('imagenBase64 devuelve data URI y bloquea rutas fuera de assets', () => {
    expect(servicio.imagenBase64('encabezado.jpg')).toMatch(
      /^data:image\/jpeg;base64,/,
    );
    expect(() => servicio.imagenBase64('../../app.module.ts')).toThrow();
  });
});
