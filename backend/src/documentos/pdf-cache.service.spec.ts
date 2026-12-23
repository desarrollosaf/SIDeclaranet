import type { ConfigService } from '@nestjs/config';
import { existsSync } from 'fs';
import { mkdtemp, readdir, rm } from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { ArchivosService } from './archivos.service';
import type { GeneradorPdfService } from './generador-pdf.service';
import { PdfCacheService } from './pdf-cache.service';

describe('PdfCacheService', () => {
  const opciones = { formato: 'A4' as const };
  const contenido = Buffer.from('%PDF-1');
  const pdf = {
    generar: jest.fn(),
    motorActivo: jest.fn().mockReturnValue('chromium'),
  };
  let tmpDir: string;
  let servicio: PdfCacheService;

  const carpeta = (id: number) => path.join(tmpDir, 'pdf-cache', String(id));

  beforeAll(async () => {
    tmpDir = await mkdtemp(path.join(os.tmpdir(), 'pdf-cache-'));
    const config = { get: () => tmpDir } as unknown as ConfigService;
    servicio = new PdfCacheService(
      new ArchivosService(config),
      pdf as unknown as GeneradorPdfService,
    );
  });

  beforeEach(() => {
    pdf.generar.mockReset();
    pdf.generar.mockResolvedValue(contenido);
  });

  afterAll(async () => {
    await rm(tmpDir, { recursive: true, force: true }).catch(() => undefined);
  });

  it('sin cachear genera el PDF y no escribe nada en disco', async () => {
    expect(await servicio.generar(1, '<p>a</p>', opciones, false)).toEqual(
      contenido,
    );
    expect(pdf.generar).toHaveBeenCalledWith('<p>a</p>', opciones);
    expect(existsSync(path.join(tmpDir, 'pdf-cache'))).toBe(false);
  });

  it('genera una sola vez, sirve desde disco y borra la versión anterior al cambiar', async () => {
    expect(await servicio.generar(2, '<p>a</p>', opciones, true)).toEqual(
      contenido,
    );
    expect(pdf.generar).toHaveBeenCalledTimes(1);
    const [anterior] = await readdir(carpeta(2));
    expect(anterior).toMatch(/\.pdf$/);

    expect(await servicio.generar(2, '<p>a</p>', opciones, true)).toEqual(
      contenido,
    );
    expect(pdf.generar).toHaveBeenCalledTimes(1);

    await servicio.generar(2, '<p>b</p>', opciones, true);
    expect(pdf.generar).toHaveBeenCalledTimes(2);
    const archivos = await readdir(carpeta(2));
    expect(archivos).toHaveLength(1);
    expect(archivos[0]).not.toBe(anterior);
  });

  it('dos peticiones simultáneas comparten una sola generación', async () => {
    pdf.generar.mockImplementation(
      () => new Promise((ok) => setTimeout(() => ok(contenido), 50)),
    );
    const [a, b] = await Promise.all([
      servicio.generar(3, '<p>a</p>', opciones, true),
      servicio.generar(3, '<p>a</p>', opciones, true),
    ]);
    expect(pdf.generar).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
  });
});
