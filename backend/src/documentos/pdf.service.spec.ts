import { ServiceUnavailableException } from '@nestjs/common';
import puppeteer from 'puppeteer-core';
import { PdfService } from './pdf.service';

jest.mock('puppeteer-core');

const lanzar = (puppeteer as unknown as { launch: jest.Mock }).launch;

describe('PdfService', () => {
  const pagina = {
    setContent: jest.fn(),
    pdf: jest.fn(),
    close: jest.fn(),
    setJavaScriptEnabled: jest.fn(),
    setRequestInterception: jest.fn(),
    on: jest.fn(),
  };
  const navegador = {
    connected: true,
    newPage: jest.fn(),
    on: jest.fn(),
    close: jest.fn(),
  };
  let servicio: PdfService;

  const entorno = { ...process.env };

  beforeEach(() => {
    jest.resetAllMocks();
    process.env.PUPPETEER_EXECUTABLE_PATH = '/usr/bin/chromium-fake';
    navegador.connected = true;
    navegador.newPage.mockResolvedValue(pagina);
    navegador.close.mockResolvedValue(undefined);
    pagina.setContent.mockResolvedValue(undefined);
    pagina.pdf.mockResolvedValue(new Uint8Array([0x25, 0x50, 0x44, 0x46]));
    pagina.close.mockResolvedValue(undefined);
    pagina.setJavaScriptEnabled.mockResolvedValue(undefined);
    pagina.setRequestInterception.mockResolvedValue(undefined);
    lanzar.mockResolvedValue(navegador);
    servicio = new PdfService();
  });

  afterEach(() => {
    process.env = { ...entorno };
  });

  it('apaga JavaScript y solo deja pasar data URIs', async () => {
    await servicio.generar('<p>x</p>', { formato: 'A4' });
    expect(pagina.setJavaScriptEnabled).toHaveBeenCalledWith(false);
    expect(pagina.setRequestInterception).toHaveBeenCalledWith(true);
    const llamadas = pagina.on.mock.calls as [string, (p: unknown) => void][];
    const manejador = llamadas.find((c) => c[0] === 'request')![1];
    const peticion = (url: string) => ({
      url: () => url,
      continue: jest.fn().mockResolvedValue(undefined),
      abort: jest.fn().mockResolvedValue(undefined),
    });
    const datos = peticion('data:image/png;base64,AAAA');
    const externa = peticion('http://169.254.169.254/');
    manejador(datos);
    manejador(externa);
    expect(datos.continue).toHaveBeenCalled();
    expect(externa.abort).toHaveBeenCalled();
    expect(externa.continue).not.toHaveBeenCalled();
  });

  it('genera el PDF con las opciones y cierra la pestaña', async () => {
    const buffer = await servicio.generar('<p>hola</p>', {
      formato: 'letter',
      horizontal: true,
      margenes: { top: '3cm', right: '2cm', bottom: '2cm', left: '2cm' },
    });
    expect(buffer.toString()).toBe('%PDF');
    expect(lanzar).toHaveBeenCalledWith(
      expect.objectContaining({
        executablePath: '/usr/bin/chromium-fake',
        args: [],
      }),
    );
    expect(pagina.pdf).toHaveBeenCalledWith(
      expect.objectContaining({
        format: 'letter',
        landscape: true,
        displayHeaderFooter: false,
      }),
    );
    expect(pagina.close).toHaveBeenCalledTimes(1);
  });

  it('solo apaga el aislamiento de Chromium si se pide', async () => {
    process.env.PDF_CHROMIUM_SIN_SANDBOX = 'true';
    await servicio.generar('<p/>', { formato: 'A4' });
    expect(lanzar).toHaveBeenCalledWith(
      expect.objectContaining({
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      }),
    );
  });

  it('cierra la pestaña aunque falle la generación', async () => {
    pagina.pdf.mockRejectedValue(new Error('falla'));
    await expect(servicio.generar('<p/>', { formato: 'A4' })).rejects.toThrow(
      'falla',
    );
    expect(pagina.close).toHaveBeenCalledTimes(1);
  });

  it('reutiliza el navegador y lo relanza si se desconectó', async () => {
    await servicio.generar('<p/>', { formato: 'A4' });
    await servicio.generar('<p/>', { formato: 'A4' });
    expect(lanzar).toHaveBeenCalledTimes(1);
    navegador.connected = false;
    await servicio.generar('<p/>', { formato: 'A4' });
    expect(lanzar).toHaveBeenCalledTimes(2);
  });

  it('cierra el navegador al destruir el módulo', async () => {
    await servicio.generar('<p/>', { formato: 'A4' });
    await servicio.onModuleDestroy();
    expect(navegador.close).toHaveBeenCalled();
  });

  describe('fila de generación', () => {
    it('con PDF_MAX_SIMULTANEOS=1 el segundo generar() espera a que termine el primero', async () => {
      process.env.PDF_MAX_SIMULTANEOS = '1';
      let liberarPrimero!: () => void;
      const primeraEspera = new Promise<void>((resolver) => {
        liberarPrimero = resolver;
      });
      pagina.pdf.mockImplementationOnce(async () => {
        await primeraEspera;
        return new Uint8Array([0x25, 0x50, 0x44, 0x46]);
      });

      const primero = servicio.generar('<p/>', { formato: 'A4' });
      // Deja que el primero entre a pagina.pdf antes de lanzar el segundo.
      await new Promise((r) => setTimeout(r, 0));
      const segundo = servicio.generar('<p/>', { formato: 'A4' });

      await new Promise((r) => setTimeout(r, 0));
      expect(navegador.newPage).toHaveBeenCalledTimes(1);

      liberarPrimero();
      await Promise.all([primero, segundo]);
      expect(navegador.newPage).toHaveBeenCalledTimes(2);
    });

    it('con PDF_MAX_COLA=0 no hay límite de espera', async () => {
      process.env.PDF_MAX_SIMULTANEOS = '1';
      process.env.PDF_MAX_COLA = '0';
      let liberarPrimero!: () => void;
      pagina.pdf.mockImplementationOnce(
        () =>
          new Promise((resolver) => {
            liberarPrimero = () =>
              resolver(new Uint8Array([0x25, 0x50, 0x44, 0x46]));
          }),
      );

      const primero = servicio.generar('<p/>', { formato: 'A4' });
      await new Promise((r) => setTimeout(r, 0));
      const segundo = servicio.generar('<p/>', { formato: 'A4' });

      liberarPrimero();
      await expect(Promise.all([primero, segundo])).resolves.toBeDefined();
    });

    it('con PDF_MAX_COLA=1 el que excede la cola recibe 503', async () => {
      process.env.PDF_MAX_SIMULTANEOS = '1';
      process.env.PDF_MAX_COLA = '1';
      let liberarPrimero!: () => void;
      pagina.pdf.mockImplementationOnce(
        () =>
          new Promise((resolver) => {
            liberarPrimero = () =>
              resolver(new Uint8Array([0x25, 0x50, 0x44, 0x46]));
          }),
      );
      pagina.pdf.mockResolvedValue(new Uint8Array([0x25, 0x50, 0x44, 0x46]));

      // Activo (1) + en espera (1, llena la cola): ambos arrancan antes del rechazo.
      const activo = servicio.generar('<p/>', { formato: 'A4' });
      await new Promise((r) => setTimeout(r, 0));
      const enCola = servicio.generar('<p/>', { formato: 'A4' });
      await new Promise((r) => setTimeout(r, 0));

      await expect(
        servicio.generar('<p/>', { formato: 'A4' }),
      ).rejects.toBeInstanceOf(ServiceUnavailableException);

      liberarPrimero();
      await Promise.all([activo, enCola]);
    });
  });
});
