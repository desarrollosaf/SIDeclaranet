import { NotFoundException } from '@nestjs/common';
import { PdfCacheService } from '../documentos/pdf-cache.service';
import { OpcionesPdf } from '../documentos/pdf.service';
import { PlantillasService } from '../documentos/plantillas.service';
import { Modelo } from './blade/valores';
import {
  conservarSangrias,
  DeclaracionPdfService,
  documentoHtml,
  elegirVista,
  encabezadoHtml,
  pieHtml,
} from './declaracion-pdf.service';
import type { CargadorEloquent } from './eloquent/cargador';
import type { Arbol } from './eloquent/tipos';

const plano = (html: string) => html.replace(/\s+/g, ' ');

describe('elegirVista', () => {
  it('usa la completa con nivel 26 a 43 o 46 en adelante (versionDeclaracion)', () => {
    for (const nivel of ['26-1', '32-1', '43', '46-1', 50]) {
      expect(elegirVista(nivel)).toBe('index');
    }
  });

  it('usa la reducida hasta el 25, en 44 y 45, y sin nivel', () => {
    for (const nivel of ['10-1', '25', '44-1', '45', null, '', 'N/A']) {
      expect(elegirVista(nivel)).toBe('indexc');
    }
  });
});

describe('encabezado y pie', () => {
  it('el encabezado coloca la imagen a 16 mm, 10 mm y 270 mm de ancho', () => {
    const html = encabezadoHtml('data:image/jpeg;base64,AAA');
    expect(html).toContain('src="data:image/jpeg;base64,AAA"');
    expect(html).toContain('left:16mm;top:10mm;width:270mm');
  });

  it('el pie es "Página X/Y" en helvetica 8, alineado a la izquierda a 762.7 pt', () => {
    const html = pieHtml();
    expect(html).toContain(
      'Página <span class="pageNumber"></span>/<span class="totalPages"></span>',
    );
    expect(html).toContain('font-size:8pt');
    expect(html).toContain('text-align:left');
    expect(html).toContain('margin:calc(10mm + 0.6pt) 0 0 762.7pt;width:80pt');
  });

  it('conserva como TCPDF los espacios del mismo renglón al inicio de una celda', () => {
    expect(conservarSangrias('<td colspan="2">  JOYAS </td>')).toBe(
      '<td colspan="2">&nbsp;&nbsp;JOYAS </td>',
    );
    for (const html of ['<td>\n    JOYAS</td>', '<td>  <b>x</b></td>']) {
      expect(conservarSangrias(html)).toBe(html);
    }
  });

  it('el documento lleva el título con el año', () => {
    expect(documentoHtml('<p>x</p>', 2026)).toContain(
      '<title>Declaracion patrimonial e intereses 2026</title>',
    );
  });
});

describe('DeclaracionPdfService', () => {
  const plantillas = new PlantillasService();
  const cache = {
    generar: jest.fn<
      Promise<Buffer>,
      [number, string, OpcionesPdf, boolean, string?]
    >(),
    servirPorSello: jest.fn<Promise<Buffer | null>, [number, string]>(),
    motorActivo: jest.fn<'chromium' | 'pdfkit', []>(),
  };
  const consulta = jest.fn<
    Promise<unknown[]>,
    [string, { replacements: Record<string, unknown> }]
  >();
  const declaranet = { query: consulta };
  const consultaPrincipal = jest.fn<Promise<unknown[]>, [string, unknown]>();
  const principal = { query: consultaPrincipal };
  const cargador = {
    buscar: jest.fn<
      Promise<Modelo | null>,
      [string, Record<string, unknown>, Arbol]
    >(),
  };
  let servicio: DeclaracionPdfService;

  const modelo = (clase: string, atributos: Record<string, unknown>) =>
    new Modelo(clase, atributos);

  beforeEach(() => {
    jest.resetAllMocks();
    // Por defecto no hay PDF vigente (se arma el HTML); el motor es chromium.
    cache.servirPorSello.mockResolvedValue(null);
    cache.motorActivo.mockReturnValue('chromium');
    servicio = new DeclaracionPdfService(
      cargador as unknown as CargadorEloquent,
      plantillas,
      cache as unknown as PdfCacheService,
      declaranet as never,
      principal as never,
    );
  });

  const prepararDeclaracion = (
    tipo: number,
    nivel: string,
    extra: Record<string, unknown> = {},
  ) => {
    consulta.mockImplementation((sql) =>
      Promise.resolve(
        sql.includes('SELECT nivel_cargo') ? [{ nivel_cargo: nivel }] : [],
      ),
    );
    const declaracion = modelo('Declaracion', {
      id: 21,
      tipo_movimiento_id: tipo,
      situacion_personal_id: 1,
      fecha_declaracion: '2024-01-02',
      fecha_envio: '2024-01-03',
      ...extra,
    });
    declaracion.relaciones.set(
      'estatus_declaracion',
      modelo('EstatusDeclaracion', { estatus: 'Enviada' }),
    );
    declaracion.relaciones.set('tipo_movimiento', modelo('T', { valor: 'X' }));
    cargador.buscar.mockImplementation((clase) =>
      Promise.resolve(
        clase === 'Declaracion'
          ? declaracion
          : modelo('ServidorPublico', {
              nombre: 'ANA',
              primer_apellido: 'RUIZ',
            }),
      ),
    );
    return declaracion;
  };

  it('404 si la declaración no es del servidor', async () => {
    consulta.mockResolvedValue([]);
    await expect(servicio.generar(1, 99)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(consulta.mock.calls[0][1].replacements).toEqual({
      declaracionId: 99,
      servidorId: 1,
    });
    expect(cargador.buscar).not.toHaveBeenCalled();
  });

  it('404 si el servidor ya no existe', async () => {
    consulta.mockResolvedValue([{ nivel_cargo: '32-1' }]);
    cargador.buscar.mockResolvedValue(null);
    await expect(servicio.generarHtml(1, 5)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('elige la vista por el nivel de la declaración', async () => {
    prepararDeclaracion(1, '32-1');
    expect((await servicio.generarHtml(1, 21)).vista).toBe('index');
    prepararDeclaracion(1, '10-1');
    expect((await servicio.generarHtml(1, 21)).vista).toBe('indexc');
  });

  it('sin nivel en la declaración usa el del padrón', async () => {
    prepararDeclaracion(1, null as unknown as string);
    consultaPrincipal.mockResolvedValue([{ nivel_cargo: '30-2' }]);
    expect((await servicio.generarHtml(1, 21)).vista).toBe('index');
    expect(consultaPrincipal.mock.calls[0][0]).toContain('servidores_publicos');
  });

  it('el tipo 5 se renderiza como declaración de intereses', async () => {
    prepararDeclaracion(5, '32-1');
    const r = await servicio.generarHtml(1, 21);
    expect(r.intereses).toBe(true);
    expect(plano(r.html)).toContain('presento mi Declaración de INTERESES');
    expect(r.html).not.toContain('DATOS GENERALES DEL DECLARANTE');
  });

  it('el estatus y la aclaración se arman como en el controlador anterior', async () => {
    prepararDeclaracion(1, '32-1', { fecha_envio_aclaracion: '2024-02-01' });
    const r = await servicio.generarHtml(1, 21);
    expect(plano(r.html)).toContain(
      'Folio: 0000000021 - Declaración entregada.',
    );
    expect(r.html).toContain(' - Aclaración entregada.');
    prepararDeclaracion(1, '32-1');
    const sinAcl = await servicio.generarHtml(1, 21);
    expect(sinAcl.html).not.toContain('<h1 align="center">ACLARACIONES</h1>');
  });

  it('una declaración sin estatus "Enviada" queda como pendiente de entregar', async () => {
    const d = prepararDeclaracion(1, '32-1');
    d.relaciones.set(
      'estatus_declaracion',
      modelo('E', { estatus: 'Terminada' }),
    );
    expect(plano((await servicio.generarHtml(1, 21)).html)).toContain(
      'Folio: 0000000021 - Declaración pendiente de entregar.',
    );
  });

  it('genera el PDF A4 horizontal con márgenes 8/40/15/25 y la imagen de encabezado que toca', async () => {
    prepararDeclaracion(1, '32-1');
    cache.generar.mockResolvedValue(Buffer.from('%PDF'));
    expect(await servicio.generar(1, 21)).toEqual(Buffer.from('%PDF'));
    const [, html, opciones] = cache.generar.mock.calls[0];
    expect(cache.generar.mock.calls[0][3]).toBe(false);
    expect(html).toContain('<!doctype html>');
    expect(opciones).toMatchObject({
      formato: 'A4',
      horizontal: true,
      margenes: {
        top: '40.39mm',
        right: '15mm',
        bottom: '25mm',
        left: '8mm',
      },
    });
    expect(opciones.pieHtml).toContain('totalPages');

    const imagen = (nombre: string) =>
      plantillas.imagenBase64(nombre).slice(0, 4000);
    expect(opciones.encabezadoHtml).toContain(imagen('encabezado.jpg'));
    expect(opciones.imagenEncabezado).toContain(imagen('encabezado.jpg'));

    prepararDeclaracion(5, '32-1');
    await servicio.generar(1, 21);
    const deIntereses = cache.generar.mock.calls[1][2];
    expect(deIntereses.encabezadoHtml).toContain(
      imagen('encabezadoInteresesD.jpg'),
    );
    expect(deIntereses.imagenEncabezado).toContain(
      imagen('encabezadoInteresesD.jpg'),
    );
  });

  it('precalentarCache arma el PDF pidiendo que se guarde (cachear=true)', async () => {
    prepararDeclaracion(1, '32-1');
    cache.generar.mockResolvedValue(Buffer.from('%PDF'));
    await servicio.precalentarCache(1, 21);
    expect(cache.generar).toHaveBeenCalledTimes(1);
    expect(cache.generar.mock.calls[0][0]).toBe(21);
    expect(cache.generar.mock.calls[0][3]).toBe(true);
  });

  it('precalentarCache nunca lanza aunque falle la generación', async () => {
    prepararDeclaracion(1, '32-1');
    cache.generar.mockRejectedValue(new Error('chromium caído'));
    await expect(servicio.precalentarCache(1, 21)).resolves.toBeUndefined();
  });

  it('en una enviada sirve el PDF guardado por sello SIN rearmar el HTML', async () => {
    prepararDeclaracion(1, '32-1');
    cache.servirPorSello.mockResolvedValue(Buffer.from('%PDF-guardado'));
    const r = await servicio.generar(1, 21, true);
    expect(r).toEqual(Buffer.from('%PDF-guardado'));
    // Atajo: no se arma el HTML (no se consulta el cargador) ni se regenera.
    expect(cargador.buscar).not.toHaveBeenCalled();
    expect(cache.generar).not.toHaveBeenCalled();
    expect(cache.servirPorSello.mock.calls[0][0]).toBe(21);
    expect(typeof cache.servirPorSello.mock.calls[0][1]).toBe('string');
  });

  it('si el sello no coincide, arma el HTML y guarda el PDF con ese sello', async () => {
    prepararDeclaracion(1, '32-1');
    cache.servirPorSello.mockResolvedValue(null);
    cache.generar.mockResolvedValue(Buffer.from('%PDF'));
    await servicio.generar(1, 21, true);
    expect(cargador.buscar).toHaveBeenCalled();
    expect(cache.generar).toHaveBeenCalledTimes(1);
    expect(cache.generar.mock.calls[0][3]).toBe(true);
    expect(typeof cache.generar.mock.calls[0][4]).toBe('string');
  });

  it('el sello cambia con la aclaración y con el motor del PDF', async () => {
    // Capturamos el sello que se calcula a partir de la consulta chica (sin armar el HTML:
    // servirPorSello devuelve algo, así que el atajo corta ahí).
    const selloDe = async (
      fila: Record<string, unknown>,
      motor: 'chromium' | 'pdfkit',
    ) => {
      consulta.mockResolvedValue([fila]);
      cache.motorActivo.mockReturnValue(motor);
      cache.servirPorSello.mockReset();
      cache.servirPorSello.mockResolvedValue(Buffer.from('x'));
      await servicio.generar(1, 21, true);
      return cache.servirPorSello.mock.calls[0][1];
    };
    const fila = {
      nivel_cargo: '32-1',
      fecha_envio: '2024-01-03',
      updated_at: '2024-01-03 10:00:00',
    };
    const base = await selloDe(
      { ...fila, fecha_envio_aclaracion: null },
      'chromium',
    );
    const conAclaracion = await selloDe(
      { ...fila, fecha_envio_aclaracion: '2024-02-01' },
      'chromium',
    );
    const otroMotor = await selloDe(
      { ...fila, fecha_envio_aclaracion: null },
      'pdfkit',
    );
    // Un borrador de aclaración mueve updated_at: el sello cambia y el PDF se rearma.
    const conBorrador = await selloDe(
      {
        ...fila,
        fecha_envio_aclaracion: null,
        updated_at: '2024-03-01 09:00:00',
      },
      'chromium',
    );
    expect(conAclaracion).not.toBe(base);
    expect(otroMotor).not.toBe(base);
    expect(conBorrador).not.toBe(base);
  });

  it('las aclaraciones de secciones con respaldo se piden por dueño y se imprimen', async () => {
    prepararDeclaracion(1, '32-1', { fecha_envio_aclaracion: '2024-02-01' });
    const base = consulta.getMockImplementation();
    consulta.mockImplementation((sql, opciones) =>
      sql.includes('FROM aclaraciones a')
        ? Promise.resolve([
            {
              id: 3,
              tipo: 'App\\Viajes',
              aclaracionable_id: 21,
              observaciones: 'ACL DE VIAJES',
              de_registro: 0,
              origen: 21,
            },
          ])
        : base!(sql, opciones),
    );
    const { html } = await servicio.generarHtml(1, 21);
    expect(html).toContain('ACL DE VIAJES');
    const llamada = consulta.mock.calls.find((c) =>
      c[0].includes('FROM aclaraciones a'),
    );
    expect(llamada?.[0]).toContain('LEFT JOIN aclaraciones_origen');
    expect(llamada?.[0]).toContain('FROM `vehiculos` WHERE');
    expect(llamada?.[1].replacements).toMatchObject({ declaracionId: 21 });
  });

  it('precarga por relación solo las aclaraciones sin respaldo', async () => {
    prepararDeclaracion(1, '32-1');
    await servicio.generarHtml(1, 21);
    const arbol = cargador.buscar.mock.calls[0][2];
    expect(arbol.ingresos.aclaracionesdecl).toEqual({});
    expect(arbol.viajes?.aclaracionesdecl).toBeUndefined();
  });

  it('siempre carga el estatus: sin él, la reducida saldría como pendiente de entregar', async () => {
    for (const nivel of ['32-1', '10-1']) {
      cargador.buscar.mockClear();
      prepararDeclaracion(1, nivel);
      const { vista } = await servicio.generarHtml(1, 21);
      expect(vista).toBe(nivel === '32-1' ? 'index' : 'indexc');
      expect(cargador.buscar.mock.calls[0][2]).toHaveProperty(
        'estatus_declaracion',
      );
    }
  });
});
